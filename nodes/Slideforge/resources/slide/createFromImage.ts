import type { INodeProperties } from 'n8n-workflow';

const showOnlyForSlideCreateFromImage = {
	operation: ['createFromImage'],
	resource: ['slide'],
};

export const slideCreateFromImageDescription: INodeProperties[] = [
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		default: 'data',
		required: true,
		displayOptions: {
			show: showOnlyForSlideCreateFromImage,
		},
		hint: 'The name of the input binary field holding a PNG, JPEG or WebP picture of one slide (max 10 MB)',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: showOnlyForSlideCreateFromImage,
		},
		options: [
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
		],
	},
];
