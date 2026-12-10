import type { INodeProperties } from 'n8n-workflow';
import { placeRows, rowsProperty } from './rows';

const showOnlyForSlideCreateFromIntent = {
	operation: ['createFromIntent'],
	resource: ['slide'],
};

// Context and Takeaway are slide content, so from version 1.1 they sit beside Headline: a
// workflow written as JSON puts them there, and under Options n8n dropped them without a word.
// Version 1 nodes (every workflow saved before 1.1) keep them under Options, unchanged.
const contentField = (displayName: string, name: string, description: string): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	default: '',
	displayOptions: {
		show: { ...showOnlyForSlideCreateFromIntent, '@version': [{ _cnd: { gte: 1.1 } }] },
	},
	description,
	routing: {
		send: {
			type: 'body',
			property: name,
			value: '={{ $value || undefined }}',
		},
	},
});

const optionsField = (displayName: string, name: string, description: string): INodeProperties => ({
	displayName,
	name,
	type: 'string',
	default: '',
	displayOptions: {
		show: { '@version': [1] },
	},
	description,
	routing: {
		send: {
			type: 'body',
			property: name,
		},
	},
});

const CONTEXT = 'Sub-headline or framing line under the title';
const TAKEAWAY = 'The conclusion the audience should leave with';

export const slideCreateFromIntentDescription: INodeProperties[] = [
	{
		displayName: 'Layout Name or ID',
		name: 'form',
		type: 'options',
		typeOptions: {
			loadOptionsMethod: 'getForms',
		},
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForSlideCreateFromIntent,
		},
		description:
			'Layout to bind the content to. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		routing: {
			send: {
				type: 'body',
				property: 'form',
				// runs after every field has been merged into the body: Rows fill blocks/data only
				// where the JSON fields left them empty
				preSend: [placeRows],
			},
		},
	},
	{
		displayName: 'Headline',
		name: 'headline',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: showOnlyForSlideCreateFromIntent,
		},
		description: 'The slide title, bound verbatim',
		routing: {
			send: {
				type: 'body',
				property: 'headline',
			},
		},
	},
	contentField('Context', 'context', CONTEXT),
	contentField('Takeaway', 'takeaway', TAKEAWAY),
	{
		...rowsProperty,
		displayOptions: {
			show: showOnlyForSlideCreateFromIntent,
		},
	},
	{
		displayName: 'Blocks',
		name: 'blocks',
		type: 'json',
		default: '',
		displayOptions: {
			show: showOnlyForSlideCreateFromIntent,
		},
		description:
			'Repeating items for list, card, flow and agenda layouts, as an array of {"label","sub","detail","emphasis"} objects',
		routing: {
			send: {
				type: 'body',
				property: 'blocks',
				value: '={{ $value ? (typeof $value === "string" ? JSON.parse($value) : $value) : undefined }}',
			},
		},
	},
	{
		displayName: 'Data',
		name: 'data',
		type: 'json',
		default: '',
		displayOptions: {
			show: showOnlyForSlideCreateFromIntent,
		},
		description: 'Chart or table payload for data layouts, matching that layout schema',
		routing: {
			send: {
				type: 'body',
				property: 'data',
				value: '={{ $value ? (typeof $value === "string" ? JSON.parse($value) : $value) : undefined }}',
			},
		},
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: showOnlyForSlideCreateFromIntent,
		},
		options: [
			optionsField('Context', 'context', CONTEXT),
			{
				displayName: 'Dry Run',
				name: 'dryRun',
				type: 'boolean',
				default: false,
				description:
					'Whether to validate and forecast the cost without rendering. Free, returns no file.',
				routing: {
					send: {
						type: 'body',
						property: 'dry_run',
					},
				},
			},
			{
				displayName: 'Imagery',
				name: 'imagery',
				type: 'options',
				options: [
					{
						name: 'Off',
						value: 'off',
					},
					{
						name: 'Photo',
						value: 'photo',
					},
					{
						name: 'Wash',
						value: 'wash',
					},
				],
				default: 'photo',
				description: 'How covers and section breaks are illustrated',
				routing: {
					send: {
						type: 'body',
						property: 'imagery',
					},
				},
			},
			{
				displayName: 'Minimum Font Size',
				name: 'minFontPt',
				type: 'number',
				default: 12,
				description: 'Type floor in points. Content that cannot fit above it errors instead of shrinking.',
				routing: {
					send: {
						type: 'body',
						property: 'min_font_pt',
					},
				},
			},
			{
				displayName: 'Slide Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Human-readable name stored with the job',
				routing: {
					send: {
						type: 'body',
						property: 'name',
					},
				},
			},
			{
				displayName: 'Source Note',
				name: 'sourceNote',
				type: 'string',
				default: '',
				description: 'Attribution line printed at the foot of the slide',
				routing: {
					send: {
						type: 'body',
						property: 'source_note',
					},
				},
			},
			{
				displayName: 'Styling',
				name: 'styling',
				type: 'options',
				options: [
					{
						name: 'Clean',
						value: 'clean',
					},
					{
						name: 'Topical',
						value: 'topical',
					},
				],
				default: 'topical',
				description: 'Whether to derive the palette from the subject or keep the theme as-is',
				routing: {
					send: {
						type: 'body',
						property: 'styling',
					},
				},
			},
			optionsField('Takeaway', 'takeaway', TAKEAWAY),
			{
				displayName: 'Theme ID',
				name: 'themeId',
				type: 'string',
				default: '',
				description: 'Theme to render with. Leave empty for the account default.',
				routing: {
					send: {
						type: 'body',
						property: 'theme_id',
					},
				},
			},
			{
				displayName: 'Variant',
				name: 'variant',
				type: 'string',
				default: '',
				description: 'Pin a specific variant of the layout instead of letting SlideForge choose',
				routing: {
					send: {
						type: 'body',
						property: 'variant',
					},
				},
			},
			{
				displayName: 'Writing Direction',
				name: 'direction',
				type: 'options',
				options: [
					{
						name: 'Left to Right',
						value: 'ltr',
					},
					{
						name: 'Right to Left',
						value: 'rtl',
					},
				],
				default: 'ltr',
				description: 'Right to left also mirrors the composition, for Arabic and Hebrew',
				routing: {
					send: {
						type: 'body',
						property: 'direction',
					},
				},
			},
		],
	},
];
