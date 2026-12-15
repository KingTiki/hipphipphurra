import { translate } from '../public/i18n.js';

export function createTransports(config) {
  const t = (key, values) => translate(config.teamsLanguage || 'de', key, values);
  async function sendCard(title, lines, greeting) {
    const body = {
      type: 'message',
      attachments: [
        {
          contentType: 'application/vnd.microsoft.card.adaptive',
          contentUrl: null,
          content: {
            $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
            type: 'AdaptiveCard',
            version: '1.2',
            body: [
              { type: 'TextBlock', text: title, weight: 'Bolder', size: 'Large', wrap: true },
              ...lines.map((text) => ({ type: 'TextBlock', text, wrap: true })),
              { type: 'TextBlock', text: greeting, spacing: 'Medium', wrap: true },
            ],
            actions: [{ type: 'Action.OpenUrl', title: t('teamsAction'), url: config.baseUrl }],
          },
        },
      ],
    };
    const response = await fetch(config.teamsWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
    });
    if (!response.ok) {
      const error = new Error('Teams delivery failed.');
      error.code = `TEAMS_HTTP_${response.status}`;
      throw error;
    }
    await response.body?.cancel();
  }
  return {
    sendTeams({ people }) {
      const lines = people.map((person) =>
        t(person.turningAge === null ? 'teamsPerson' : 'teamsPersonAge', {
          name: person.name,
          age: person.turningAge,
        }),
      );
      return sendCard(t('teamsTitle'), lines, t('teamsGreeting'));
    },
    sendTeamsTest() {
      return sendCard(t('teamsTestTitle'), [], t('teamsTestBody'));
    },
  };
}
