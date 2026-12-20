import { describe, expect, it } from 'vitest';
import geo from '../src/data/odisha-districts-geo.json';

const EXPECTED = [
	'angul',
	'balangir',
	'balasore',
	'bargarh',
	'bhadrak',
	'boudh',
	'cuttack',
	'deogarh',
	'dhenkanal',
	'gajapati',
	'ganjam',
	'jagatsinghpur',
	'jajpur',
	'jharsuguda',
	'kalahandi',
	'kandhamal',
	'kendrapara',
	'kendujhar',
	'khordha',
	'koraput',
	'malkangiri',
	'mayurbhanj',
	'nabarangpur',
	'nayagarh',
	'nuapada',
	'puri',
	'rayagada',
	'sambalpur',
	'subarnapur',
	'sundargarh'
];

describe('odisha district geometry', () => {
	it('contains an SVG path and label point for all 30 districts', () => {
		const districts = (geo as { districts: Record<string, unknown> }).districts;
		expect(Object.keys(districts).sort()).toEqual([...EXPECTED].sort());
		for (const slug of EXPECTED) {
			const item = (districts as Record<string, { path: string; cx: number; cy: number }>)[slug];
			expect(item.path.startsWith('M')).toBe(true);
			expect(item.path.endsWith('Z')).toBe(true);
			expect(item.path).not.toMatch(/NaN|undefined/);
			expect(item.cx).toBeGreaterThan(0);
			expect(item.cx).toBeLessThan(720);
			expect(item.cy).toBeGreaterThan(0);
			expect(item.cy).toBeLessThan(600);
		}
	});

	it('uses a 720x600 viewBox matching the label bounds', () => {
		expect((geo as { viewBox: string }).viewBox).toBe('0 0 720 600');
	});
});
