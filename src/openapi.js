const ref = (name) => ({ $ref: '#/components/schemas/' + name });
const json = (schema, example) => ({ 'application/json': { schema, example } });
const response = (description, schema, example) => ({ description, content: json(schema, example) });
const error = (code, message) => response(message, ref('Error'), { code, error: message, params: {} });
const internal = error('internal', 'Internal server error.');
const writeErrors = {
  403: error('invalidRequest', 'Missing write header or forbidden origin.'),
  500: internal,
};
const bodyErrors = {
  400: error('invalidDay', 'Invalid JSON, name or birthday.'),
  413: error('tooLarge', 'Request exceeds 16 KiB.'),
  415: error('jsonExpected', 'Expected application/json.'),
};
const editErrors = {
  404: error('deleted', 'Employee no longer exists.'),
  409: error('conflict', 'Entry changed. Reload the employee list before retrying.'),
};

const date = { type: 'string', format: 'date' };
const timestamp = { type: 'string', format: 'date-time' };
const id = { type: 'string', format: 'uuid' };
const age = { type: ['integer', 'null'], minimum: 0 };
const fields = {
  name: { type: 'string', minLength: 1, maxLength: 120, description: 'Whitespace is trimmed and collapsed.' },
  day: { type: 'integer', minimum: 1, maximum: 31 },
  month: { type: 'integer', minimum: 1, maximum: 12 },
  year: { type: ['integer', 'null'], minimum: 1900, description: 'Omit or use null if unknown.' },
};
const employee = {
  ...fields,
  id,
  createdAt: timestamp,
  updatedAt: timestamp,
  nextDate: date,
  daysUntil: { type: 'integer', minimum: 0 },
  turningAge: age,
  currentAge: age,
  isToday: { type: 'boolean' },
};
const input = { name: 'Alex Example', day: 15, month: 6, year: 1990 };
const example = {
  ...input,
  id: '39eb385b-5182-49e5-a1ae-39fa8bd67760',
  createdAt: '2026-01-02T09:00:00.000Z',
  updatedAt: '2026-01-02T09:00:00.000Z',
  nextDate: '2026-06-15',
  daysUntil: 1,
  turningAge: 36,
  currentAge: 35,
  isToday: false,
};
const requestBody = {
  required: true,
  description:
    'Supply a valid calendar date, not in the future. February 29 is observed on February 28 in non-leap years.',
  content: json(ref('Birthday'), input),
};
const writeHeader = {
  name: 'X-Hipphipphurra',
  in: 'header',
  required: true,
  description: 'Required for writes. This is not authentication.',
  schema: { type: 'string', enum: ['1'], default: '1' },
};
const editParameters = [
  { name: 'id', in: 'path', required: true, schema: id, description: 'Employee ID from the directory.' },
  writeHeader,
  {
    name: 'X-Expected-Updated-At',
    in: 'header',
    schema: timestamp,
    description: 'Copy updatedAt exactly from the original entry. Omitting this disables conflict detection.',
  },
];
const language = {
  name: 'Accept-Language',
  in: 'header',
  schema: { type: 'string', enum: ['en', 'de'] },
  description: 'Language for errors, sorting and calendar text. Defaults to English.',
};
const calendarHeaders = { 'Content-Language': { schema: { type: 'string', enum: ['en', 'de'] } } };

export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'Hipphipphurra API',
    // Published images use the release tag; source builds report the API revision.
    version: process.env.APP_VERSION || '1.1.1',
    description:
      '**Try it out uses live data.** Anyone with access can read, change or delete entries. Use a test instance for experiments. All dates use Europe/Berlin.',
  },
  servers: [{ url: '/' }],
  security: [],
  tags: [
    { name: 'Employees', description: 'Manage the shared birthday directory.' },
    { name: 'Calendar', description: 'Subscribe to the localized iCalendar feed.' },
    { name: 'Server', description: 'Inspect configuration and availability.' },
  ],
  paths: {
    '/api/employees': {
      parameters: [language],
      get: {
        tags: ['Employees'],
        operationId: 'listEmployees',
        summary: 'List birthdays in countdown order',
        responses: {
          200: response('Birthday directory', { type: 'array', items: ref('Employee') }, [example]),
          500: internal,
        },
      },
      post: {
        tags: ['Employees'],
        operationId: 'createEmployee',
        summary: 'Add a birthday',
        parameters: [writeHeader],
        requestBody,
        responses: { 201: response('Created', ref('Employee'), example), ...writeErrors, ...bodyErrors },
      },
    },
    '/api/employees/{id}': {
      parameters: [language, ...editParameters],
      put: {
        tags: ['Employees'],
        operationId: 'updateEmployee',
        summary: 'Replace a birthday',
        requestBody,
        responses: {
          200: response('Updated', ref('Employee'), example),
          ...writeErrors,
          ...bodyErrors,
          ...editErrors,
        },
      },
      delete: {
        tags: ['Employees'],
        operationId: 'deleteEmployee',
        summary: 'Delete a birthday',
        responses: {
          200: response(
            'Deleted',
            { type: 'object', required: ['ok'], properties: { ok: { type: 'boolean', const: true } } },
            { ok: true },
          ),
          ...writeErrors,
          ...editErrors,
        },
      },
    },
    '/api/teams/test': {
      post: {
        tags: ['Server'],
        operationId: 'testTeams',
        summary: 'Send a real test message to the configured Teams channel',
        description:
          'Sends a fixed card without employee data. One attempt per minute per server, independent of birthday reminders. No request body.',
        parameters: [language, writeHeader],
        responses: {
          200: response(
            'Webhook accepted the message; verify delivery in Teams',
            { type: 'object', required: ['ok'], properties: { ok: { type: 'boolean', const: true } } },
            { ok: true },
          ),
          ...writeErrors,
          429: {
            ...error('teamsCooldown', 'Wait before testing again.'),
            headers: { 'Retry-After': { description: 'Seconds remaining', schema: { type: 'integer' } } },
          },
          502: error('teamsFailed', 'Webhook delivery could not be confirmed.'),
          503: error('teamsDisabled', 'No Teams webhook configured.'),
        },
      },
    },
    '/calendar.ics': {
      parameters: [
        language,
        {
          name: 'lang',
          in: 'query',
          schema: { type: 'string', enum: ['en', 'de'] },
          description: 'Overrides the language header for subscriptions.',
        },
      ],
      get: {
        tags: ['Calendar'],
        operationId: 'getCalendar',
        summary: 'Download recurring all-day birthdays',
        responses: {
          200: {
            description: 'iCalendar feed',
            headers: calendarHeaders,
            content: { 'text/calendar': { schema: { type: 'string' } } },
          },
          500: internal,
        },
      },
      head: {
        tags: ['Calendar'],
        operationId: 'getCalendarHeaders',
        summary: 'Inspect calendar headers',
        responses: {
          200: { description: 'Calendar metadata without a body', headers: calendarHeaders },
          500: { description: 'Could not generate the calendar' },
        },
      },
    },
    '/api/config': {
      get: {
        tags: ['Server'],
        operationId: 'getConfig',
        summary: 'Read public configuration and the Berlin date',
        responses: {
          200: response(
            'Public settings',
            {
              type: 'object',
              required: ['teamsEnabled', 'calendarUrl', 'timeZone', 'today'],
              properties: {
                teamsEnabled: { type: 'boolean' },
                calendarUrl: { type: 'string', format: 'uri' },
                timeZone: { type: 'string', const: 'Europe/Berlin' },
                today: date,
              },
            },
            {
              teamsEnabled: false,
              calendarUrl: 'http://localhost:3000/calendar.ics',
              timeZone: 'Europe/Berlin',
              today: '2026-06-14',
            },
          ),
          500: internal,
        },
      },
    },
    '/health': {
      get: {
        tags: ['Server'],
        operationId: 'checkHealth',
        summary: 'Check server and employee table access',
        responses: {
          200: response(
            'Healthy',
            { type: 'object', required: ['status'], properties: { status: { type: 'string', const: 'ok' } } },
            { status: 'ok' },
          ),
          500: internal,
        },
      },
    },
  },
  components: {
    schemas: {
      Birthday: { type: 'object', required: ['name', 'day', 'month'], properties: fields },
      Employee: { type: 'object', required: Object.keys(employee), properties: employee },
      Error: {
        type: 'object',
        required: ['code', 'error'],
        properties: {
          code: { type: 'string', description: 'Stable error identifier.' },
          error: { type: 'string', description: 'Localized message.' },
          params: { type: 'object', additionalProperties: true },
        },
      },
    },
  },
};
