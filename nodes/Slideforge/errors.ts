import {
	NodeOperationError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IN8nHttpFullResponse,
	type INode,
	type INodeExecutionData,
} from 'n8n-workflow';

/**
 * n8n replaces the message of any failed HTTP call with a generic sentence per status code
 * ("Your request is invalid…") and keeps our reason only in a field the AI Agent tool never
 * sees. Every request therefore ignores HTTP status errors, and this turns a failed answer into
 * an error whose message is our own reason and remedy.
 */
export function apiError(node: INode, statusCode: number, body: unknown): NodeOperationError {
	let text = Buffer.isBuffer(body) ? body.toString('utf8') : body;
	if (typeof text === 'string') {
		try {
			text = JSON.parse(text);
		} catch {
			// not JSON: shown as it came
		}
	}
	const envelope = (typeof text === 'object' && text !== null ? text : {}) as IDataObject;
	const detail = envelope.detail ?? envelope.title ?? (typeof text === 'string' ? text : '');
	const reason = typeof detail === 'string' ? detail : JSON.stringify(detail);
	const remedy = typeof envelope.remedy === 'string' ? ` ${envelope.remedy}` : '';
	return new NodeOperationError(node, `SlideForge ${statusCode}: ${reason}${remedy}`.trim(), {
		description: envelope.code ? `Error code: ${envelope.code as string}` : undefined,
	});
}

export async function surfaceApiError(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (response.statusCode >= 400) {
		throw apiError(this.getNode(), response.statusCode, response.body);
	}
	return items;
}
