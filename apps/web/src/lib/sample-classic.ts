export type AssessmentMode = 'classic' | 'competitive' | 'race';

export const SAMPLE_CLASSIC_ASSESSMENT = {
	schemaVersion: 1,
	mode: 'classic' as const,
	title: 'Computer Networks & Coding Check',
	description: 'Mixed-format assessment with MCQ, short answer, typing, and JavaScript coding.',
	timeLimitMinutes: 15,
	questions: [
		{
			type: 'mcq',
			prompt: 'Which protocol resolves domain names to IP addresses?',
			options: ['DHCP', 'DNS', 'SMTP', 'ARP'],
			correctIndex: 1,
			points: 2,
			explanation: 'DNS (Domain Name System) translates human-readable hostnames into IP addresses.'
		},
		{
			type: 'short_answer',
			prompt: 'What HTTP status code means "Not Found"?',
			acceptedAnswers: ['404', '404 Not Found'],
			points: 2
		},
		{
			type: 'typing',
			prompt: 'Type the networking definition accurately.',
			passage: 'TCP guarantees reliable and ordered delivery of packets across a network.',
			points: 4
		},
		{
			type: 'coding',
			prompt: 'Write a JavaScript function `solve(input)` that returns the input string reversed.',
			language: 'javascript',
			functionName: 'solve',
			starterCode: 'function solve(input) {\n  return input.split("").reverse().join("");\n}',
			testCases: [
				{ input: 'ecap', expected: 'pace' },
				{ input: 'hello', expected: 'olleh' }
			],
			points: 5
		}
	]
};

export function downloadSampleJson(mode: AssessmentMode) {
	const payload = { ...SAMPLE_CLASSIC_ASSESSMENT, mode };
	const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = `sample-${mode}-assessment.json`;
	anchor.click();
	URL.revokeObjectURL(url);
}
