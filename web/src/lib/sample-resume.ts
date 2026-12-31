import type { ResumeData } from './types';

/** A made-up resume, used for the downloadable Typst template. */
export const sampleResume: ResumeData = {
	documentType: 'resume',
	personalInfo: {
		name: 'Jordan Example',
		phone: '555-0142',
		location: 'Springfield',
		email: 'jordan@example.com',
		website: 'example.com',
		linkedin: 'jordan-example',
		github: 'jordan-example',
	},
	profile: {
		summary:
			'Operations analyst with six years of experience turning messy spreadsheets into reporting people rely on. Comfortable with SQL, Python, and explaining results to non-technical teams.',
	},
	clearance: [],
	education: [
		{
			id: 'e1',
			institution: 'Example State University',
			location: 'Springfield',
			degree: 'Bachelor of Science',
			major: 'Information Systems',
			concentration: '',
			minor: 'Statistics',
			startDate: '2016-08',
			endDate: '2020-05',
			isPresent: false,
			bullets: ['Graduated with honors; capstone on inventory forecasting for a campus food pantry'],
		},
	],
	projects: [
		{
			id: 'p1',
			name: 'Pantry Forecast',
			stack: 'Python, PostgreSQL, SvelteKit',
			url: 'https://example.com/pantry',
			award: '',
			bullets: [
				'Built a small web app that predicts weekly demand from two years of visit records',
				'Wrote import checks that flag duplicate and out-of-range entries before they reach a report',
			],
		},
		{
			id: 'p2',
			name: 'Transit Delay Map',
			stack: 'TypeScript, D3',
			url: 'https://example.com/transit',
			award: '',
			bullets: ['Mapped public bus delay data by route and hour, with a table view for screen reader users'],
		},
	],
	workExperience: [
		{
			id: 'w1',
			title: 'Operations Analyst',
			company: 'Sample Logistics Co.',
			location: 'Springfield',
			startDate: '2022-03',
			endDate: '',
			isPresent: true,
			bullets: [
				'Replaced a manual weekly report with a scheduled SQL job, cutting preparation from five hours to 20 minutes',
				'Built a shipment exceptions dashboard used by three warehouse teams each morning',
				'Documented 40 recurring data checks so new analysts can run them without help',
			],
		},
		{
			id: 'w2',
			title: 'Junior Data Analyst',
			company: 'Placeholder Health Network',
			location: 'Riverton',
			startDate: '2020-06',
			endDate: '2022-02',
			isPresent: false,
			bullets: [
				'Cleaned and merged appointment data from four clinics into one monthly summary',
				'Created intake charts that helped managers adjust front desk staffing',
				'Trained eight colleagues on spreadsheet lookups and pivot tables',
			],
		},
	],
	leadership: [
		{
			id: 'l1',
			title: 'Volunteer Coordinator',
			organization: 'Example Community Food Pantry',
			location: 'Springfield',
			startDate: '2019-01',
			endDate: '',
			isPresent: true,
			bullets: [
				'Schedule 25 volunteers across two weekly shifts',
				'Run a short onboarding session for new volunteers each month',
			],
		},
	],
	skills: [
		{ id: 's1', category: 'Data', skills: 'SQL, PostgreSQL, Python, pandas, Excel' },
		{ id: 's2', category: 'Reporting', skills: 'Power BI, D3, technical writing' },
		{ id: 's3', category: 'Tools', skills: 'Git, Linux, Jira' },
	],
	achievements: [
		{
			id: 'a1',
			title: 'Example Data Analytics Certificate',
			date: '2023-04',
			description: 'Coursework in statistics, dashboards, and data quality',
		},
	],
	publications: [],
	publicationAuthorName: '',
	presentations: [],
	customSections: [],
	hiddenKeywords: { enabled: false, keywords: [] },
	colors: { headColor: '#22227f', textColor: '#1b1b1b', accentColor: '#22328A', linkColor: '#1d4ed8' },
	fonts: { baseSize: 11, nameSize: 24, headingSize: 17, contactSize: 10.5 },
	fontFamilies: { heading: 'Libertinus Serif', body: 'Libertinus Serif' },
	sectionOrder: [
		'profile',
		'experience',
		'projects',
		'education',
		'leadership',
		'skills',
		'achievements',
		'clearance',
		'publications',
		'presentations',
	],
};
