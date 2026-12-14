import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';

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
