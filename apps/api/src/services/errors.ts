export type DomainStatusCode = 400 | 403 | 404 | 409 | 410;

export class DomainError extends Error {
	readonly statusCode: DomainStatusCode;

	constructor(statusCode: DomainStatusCode, message: string) {
		super(message);
		this.name = 'DomainError';
		this.statusCode = statusCode;
	}
}
