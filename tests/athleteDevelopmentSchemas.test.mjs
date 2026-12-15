import test from 'node:test';
import assert from 'node:assert/strict';
import { athleteDevelopmentSchemas } from '../lib/athleteDevelopmentSchemas.mjs';

test('progress entries trim metric names and default the unit', () => {
  const result = athleteDevelopmentSchemas.progress.safeParse({
    metricName: '  Sprint speed  ',
    metricValue: 9.8,
  });

  assert.equal(result.success, true);
  assert.equal(result.data.metricName, 'Sprint speed');
  assert.equal(result.data.unit, '');
});

test('progress entries reject blank names and non-finite values', () => {
  assert.equal(
    athleteDevelopmentSchemas.progress.safeParse({ metricName: '  ', metricValue: 4.2 }).success,
    false
  );
  assert.equal(
    athleteDevelopmentSchemas.progress.safeParse({ metricName: 'Sprint speed', metricValue: Number.POSITIVE_INFINITY }).success,
    false
  );
});

test('injury reports accept supported severity and trim the body area', () => {
  const result = athleteDevelopmentSchemas.injury.safeParse({
    bodyArea: '  left ankle  ',
    severity: 'moderate',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.bodyArea, 'left ankle');
  assert.equal(result.data.severity, 'moderate');
});

test('injury reports reject missing body areas and unsupported severity', () => {
  assert.equal(
    athleteDevelopmentSchemas.injury.safeParse({ bodyArea: '  ', severity: 'mild' }).success,
    false
  );
  assert.equal(
    athleteDevelopmentSchemas.injury.safeParse({ bodyArea: 'knee', severity: 'critical' }).success,
    false
  );
});

test('linked resources require a valid URL and default to stats', () => {
  const result = athleteDevelopmentSchemas.resource.safeParse({
    title: 'Season statistics',
    url: 'https://example.com/athlete/stats',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.resourceType, 'stats');
});

test('linked resources reject invalid URLs and unsupported types', () => {
  assert.equal(
    athleteDevelopmentSchemas.resource.safeParse({ title: 'Stats', url: 'not-a-url' }).success,
    false
  );
  assert.equal(
    athleteDevelopmentSchemas.resource.safeParse({
      title: 'Stats',
      url: 'https://example.com/stats',
      resourceType: 'spreadsheet',
    }).success,
    false
  );
});
