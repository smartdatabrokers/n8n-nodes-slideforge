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
		displayName:
			'The deck is converted in the background. Follow this node with Job → Get, which waits for it, then Job → Download PowerPoint.',
		name: 'backgroundNotice',
		type: 'notice',
		default: '',
		displayOptions: {
			show: showOnlyForDeckCreateFromPdf,
		},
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
