# Calendar subscriptions

In the application, open **Subscribe → In your calendar** and subscribe using the
displayed calendar URL, such as `/calendar.ics?lang=en`.
In Outlook: **Add calendar → Subscribe from web**.
In Apple Calendar: **File → New Calendar Subscription**.

- Subscriptions pick up added, changed, and deleted entries on the next refresh.
- An ICS import is a snapshot and does not update automatically.
- Outlook adds the subscription as a separate calendar; overlay view can display it
  alongside your main calendar.
- The calendar application or service controls refreshes and reminders. The feed
  does not guarantee a notification at 08:00.
- The client fetching the feed must be able to reach the address. Microsoft or Google
  cloud services may not be able to access an intranet address.

## Teams webhook

1. Open **Workflows** in your Teams channel.
2. Choose a template such as **Send webhook alerts to a channel** with
   **When a Teams webhook request is received**. The workflow must support Adaptive Cards.
3. Select the channel and execution account. The integration requires the caller
   setting **Anyone**; the secret URL authorizes requests.
4. Set the HTTPS URL as `TEAMS_WEBHOOK_URL` in `.env`, choose `TEAMS_LANGUAGE`, and
   update the container using Compose.

Test the webhook via the API only: send `POST /api/teams/test` with the header
`X-Hipphipphurra: 1` and no body, or use **Try it out** in Swagger UI at
`/api/docs`. This sends a real message to everyone in the configured channel. Check
the channel: webhook acceptance alone does not guarantee that the workflow posted
the card. The test uses the channel language and contains no employee data.
Anyone with access can trigger a real test, including via Swagger UI. The server
allows one attempt per minute, including failed attempts. Restarting resets this
limit. Tests do not consume or retry scheduled birthday reminders.

Add another workflow owner to simplify ongoing maintenance. Tenant policies may
restrict this setup. Everyone in the channel sees the same message; individual
Teams subscriptions are not required.
[Microsoft documentation](https://learn.microsoft.com/en-us/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook?tabs=dotnet)

[Back to the README](../README.md)
