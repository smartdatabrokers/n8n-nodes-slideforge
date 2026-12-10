import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

// A row list is how workflow data arrives — a sheet's rows, an aggregated list of items, a
// webhook array — and it should land on a slide without the user hand-writing the layout's JSON.
// Rows go where the chosen layout keeps its repeating content: `blocks` for list/card/flow/agenda
// layouts, else the first REQUIRED object-array slot of the layout's data schema (metrics, stages,
// categories, cards, levels, steps, …). Explicit Blocks / Data always win.
const ROW_KEYS = ['label', 'value', 'delta', 'delta_tone', 'sub', 'detail'] as const;

const isEmpty = (v: unknown) => v === undefined || v === null || v === '';

type RowInput = Partial<Record<(typeof ROW_KEYS)[number], unknown>>;

export function cleanRows(input: unknown): IDataObject[] {
	let parsed: unknown = input;
	if (typeof input === 'string') {
		if (!input.trim()) return [];
		parsed = JSON.parse(input);
	}
	const list = Array.isArray(parsed) ? (parsed as RowInput[]) : [];
	return list
		.map((row) => {
			const out: IDataObject = {};
			for (const key of ROW_KEYS) {
				if (row && !isEmpty(row[key])) out[key] = row[key] as string;
			}
			return out;
		})
		.filter((row) => row.label !== undefined);
}

interface FormsOverview {
	families?: Array<{ form: string; binds?: string[] }>;
}

interface FormSchema {
	data_schema?: {
		required?: string[];
		properties?: Record<string, { type?: string; items?: { type?: string } }>;
	};
}

export async function placeRows(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const rows = cleanRows(this.getNodeParameter('rows', ''));
	if (!rows.length) return requestOptions;

	const body = (requestOptions.body ?? {}) as IDataObject;
	const form = this.getNodeParameter('form') as string;
	const get = async <T>(url: string) =>
		(await this.helpers.httpRequestWithAuthentication.call(this, 'slideforgeApi', {
			method: 'GET',
			url,
			json: true,
		})) as T;

	const overview = await get<FormsOverview>('https://api.slideforge.dev/v1/catalog/forms');
	const binds = overview.families?.find((f) => f.form === form)?.binds ?? [];

	if (binds.includes('blocks')) {
		if (isEmpty(body.blocks)) {
			body.blocks = rows.map(({ label, sub, detail }) => ({
				label,
				...(sub !== undefined && { sub }),
				...(detail !== undefined && { detail }),
			}));
		}
		requestOptions.body = body;
		return requestOptions;
	}

	if (binds.includes('data')) {
		const schema = await get<FormSchema>(`https://api.slideforge.dev/v1/catalog/forms/${form}`);
		const ds = schema.data_schema ?? {};
		const props = ds.properties ?? {};
		const isRowList = (name: string) =>
			props[name]?.type === 'array' && props[name]?.items?.type === 'object';
		const required = ds.required ?? [];
		const slot =
			required.find(isRowList) ?? (required.length ? undefined : Object.keys(props).find(isRowList));
		if (slot) {
			if (isEmpty(body.data)) body.data = { [slot]: rows };
			requestOptions.body = body;
			return requestOptions;
		}
	}

	throw new NodeOperationError(
		this.getNode(),
		`Layout ${form} does not take a flat row list — send its payload in Data instead. The schema is at https://api.slideforge.dev/v1/catalog/forms/${form}`,
	);
}

// A json field, not a fixedCollection: n8n cannot set a whole fixedCollection from an expression,
// and the point of Rows is `{{ $json.metrics }}` straight from a sheet, a webhook or an Aggregate
// node. `placeRows` is attached to the Layout field's routing (createFromIntent.ts) because n8n
// does not run a property's own hooks for every field type; it reads this parameter itself.
export const rowsProperty: INodeProperties = {
	displayName: 'Rows',
	name: 'rows',
	type: 'json',
	default: '',
	placeholder: '={{ $json.metrics }}',
	description:
		'One row per block, metric, stage, card or step, as an array of {"label", "value", "delta", "delta_tone", "sub", "detail"} — an expression on upstream data (Aggregate the items first when each row is its own item) or typed here. Label is required; Value and Delta feed chart and metric layouts, Delta Tone ("good", "warn", "bad" or "neutral") colours the delta chip, Sub and Detail feed list and card layouts. SlideForge places the rows where the chosen layout keeps them. Blocks / Data below take precedence when set.',
};
