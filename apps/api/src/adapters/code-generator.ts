import { randomInt } from 'node:crypto';

import type { CodeGenerator } from '../ports/repositories.ts';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

export class AlphanumericCodeGenerator implements CodeGenerator {
	generate(): string {
		let result = '';
		for (let i = 0; i < CODE_LENGTH; i += 1) {
			const index = randomInt(0, ALPHABET.length);
			result += ALPHABET[index] ?? 'A';
		}
		return result;
	}
}
