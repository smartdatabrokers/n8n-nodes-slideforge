import type { INodeProperties } from 'n8n-workflow';

const showOnlyForDeckCreateFromPdf = {
	operation: ['createFromPdf'],
	resource: ['deck'],
};

export const deckCreateFromPdfDescription: INodeProperties[] = [
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		default: 'data',
		required: true,
		displayOptions: {
			show: showOnlyForDeckCreateFromPdf,
		},
		hint: 'The name of the input binary field holding a PDF exported from PowerPoint, Keynote, Google Slides or Canva (max 50 MB)',
	},
	{
		displayName: 'Wait for Completion',
		name: 'waitForCompletion',
		type: 'boolean',
		default: true,
		displayOptions: {
			show: showOnlyForDeckCreateFromPdf,
		},
		description:
			'Whether to wait until the deck is ready (up to 10 minutes). Off returns the queued job at once; check it later with Job → Get.',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: showOnlyForDeckCreateFromPdf,
		},
		options: [
			{
				displayName: 'Deck Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Human-readable name stored with the job. Defaults to the file name.',
			},
		],
	},
];
