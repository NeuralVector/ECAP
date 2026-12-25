export const SAMPLE_CLASSIC_ASSESSMENT = {
	schemaVersion: 1,
	title: 'Computer Networks Fundamentals',
	description: 'Quick 3-question check on OSI layers, HTTP, and DNS.',
	timeLimitMinutes: 15,
	questions: [
		{
			type: 'mcq',
			prompt: 'Which protocol is responsible for resolving domain names to IP addresses?',
			options: ['DHCP', 'DNS', 'SMTP', 'ARP'],
			correctIndex: 1,
			points: 1
		},
		{
			type: 'mcq',
			prompt: 'Which HTTP status code indicates that a new resource was created?',
			options: ['200 OK', '201 Created', '204 No Content', '304 Not Modified'],
			correctIndex: 1,
			points: 1
		},
		{
			type: 'mcq',
			prompt: 'Which transport layer protocol provides reliable, ordered delivery?',
			options: ['UDP', 'ICMP', 'TCP', 'IP'],
			correctIndex: 2,
			points: 2
		}
	]
};

export function downloadSampleClassicJson() {
	const content = JSON.stringify(SAMPLE_CLASSIC_ASSESSMENT, null, 2);
	const blob = new Blob([content], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = 'sample-classic-assessment.json';
	anchor.click();
	URL.revokeObjectURL(url);
}
