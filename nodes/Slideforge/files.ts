import {
	NodeOperationError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type IN8nHttpFullResponse,
	type INodeExecutionData,
} from 'n8n-workflow';
import { apiError } from './errors';

const BASE_URL = 'https://api.slideforge.dev';
const STILL_RUNNING = new Set(['queued', 'pending', 'generating', 'executing', 'rendering']);
const LONG_POLLS = 10;

/** The picture in the item's binary field, sent as the base64 `image` the API reads. */
export async function sendImageAsBase64(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const field = this.getNodeParameter('binaryPropertyName') as string;
	this.helpers.assertBinaryData(field);
	const buffer = await this.helpers.getBinaryDataBuffer(field);
	requestOptions.body = {
		...((requestOptions.body as IDataObject) ?? {}),
		image: buffer.toString('base64'),
	};
	return requestOptions;
}

/**
 * The PDF in the item's binary field, sent as the multipart upload the API takes.
 *
 * The body is assembled by hand: the package has no runtime dependencies, and a hand-built body
 * does not depend on how n8n's HTTP client treats a FormData object.
 */
export async function sendPdfAsUpload(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const field = this.getNodeParameter('binaryPropertyName') as string;
	const meta = this.helpers.assertBinaryData(field);
	const buffer = await this.helpers.getBinaryDataBuffer(field);
	const name = (this.getNodeParameter('options.name', '') as string).trim();
	const fileName = (meta.fileName ?? 'upload.pdf').replace(/"/g, '');

	const boundary = `----slideforge${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
	const parts: Buffer[] = [
		Buffer.from(
			`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
				'Content-Type: application/pdf\r\n\r\n',
		),
		buffer,
		Buffer.from('\r\n'),
	];
	if (name) {
		parts.push(
			Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="name"\r\n\r\n${name}\r\n`),
		);
	}
	parts.push(Buffer.from(`--${boundary}--\r\n`));

	requestOptions.body = Buffer.concat(parts);
	requestOptions.json = false;
	requestOptions.headers = {
		...(requestOptions.headers ?? {}),
		'Content-Type': `multipart/form-data; boundary=${boundary}`,
	};
	return requestOptions;
}

/**
 * The PDF conversion runs in the background. Unless the user turned waiting off, hold the item
 * until the job has finished, so the next node gets a deck it can download.
 */
export async function waitForJob(
	this: IExecuteSingleFunctions,
	_items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	const queued = (
		typeof response.body === 'string' ? JSON.parse(response.body) : response.body
	) as IDataObject;
	const wait = this.getNodeParameter('waitForCompletion', true) as boolean;
	const jobId = queued.job_id as string;
	if (!wait || !jobId) {
		return [{ json: queued }];
	}

	let job: IDataObject = queued;
	for (let poll = 0; poll < LONG_POLLS; poll++) {
		const polled = (await this.helpers.httpRequestWithAuthentication.call(this, 'slideforgeApi', {
			method: 'GET',
			url: `${BASE_URL}/v1/jobs/${jobId}`,
			qs: { wait: 60 },
			headers: { 'X-SlideForge-Client': 'n8n-nodes-slideforge' },
			json: true,
			ignoreHttpStatusErrors: true,
			returnFullResponse: true,
		})) as IN8nHttpFullResponse;
		if (polled.statusCode >= 400) {
			throw apiError(this.getNode(), polled.statusCode, polled.body);
		}
		job = polled.body as IDataObject;
		if (!STILL_RUNNING.has(job.status as string)) {
			break;
		}
	}

	if (job.status === 'failed') {
		throw new NodeOperationError(
			this.getNode(),
			`The PDF could not be converted: ${(job.error_message as string) ?? 'no reason given'}`,
			{ description: `Job ${jobId}` },
		);
	}
	return [{ json: job }];
}
