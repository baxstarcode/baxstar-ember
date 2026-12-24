# Adding a contact

Brady asked for Ember to "add people to my Google Contacts": she shows and says the name, number and email, "saves
only after I confirm", then "reads the contact back from Google before saying it's saved". This is Ember's one write to
Google. It does one thing, create a contact. It cannot edit, merge or delete one.

## What he sees

1. He says or types "add a contact, Pat Example, 218-555-0142". A card opens with the three fields.
2. Ember checks Google for the same number, the same email or a very similar name, reads the details out and asks.
   If someone looks like a double, she names them and the button becomes "Add a second one".
3. He says yes or presses the button. She creates the contact, reads it back from Google, then says it is saved.

"No", a correction, a different subject or 2 minutes of quiet saves nothing.

## What stops a wrong write

| Rule | Where it is held |
| --- | --- |
| The model has no contact tool. Nothing it writes can start one | Worker: chat connectors never include the contacts grant |
| Mail and web pages can't start one. Only words he typed or spoke count. Prompts the page writes itself, which can quote mail, do not | `his` in `15-intent.jsx`, `canned` in `sendCommand` |
| No early write. A voice turn's early request is a dry run, and a dry run has no effects | `e2ContactIntent`, `e2WouldAnswer` |
| A save needs a signed ticket from a check, good for 10 minutes and for one signed-in person. It holds the exact fields. The save request can't carry any | `proxy/contacts.mjs` |
| A save needs `confirm: true`, and `anyway: true` as well when a double was flagged | `proxy/contacts.mjs` |
| A retry can't make a second one. The ticket's id is written down before Google is called, sent to Google with the contact, and never sent twice | `ContactDesk`, in the Durable Object |
| "Saved" is said only after a read-back that matches. Otherwise she says what she doesn't know | `ContactDesk.readBack` |
| Logs hold fixed words. No name, number or email | `proxy/contacts.mjs` |

## The Google permission

It has its own sign-in, separate from Gmail, Calendar and Drive, and its own Durable Object, so chat never holds a
token that can write. Google has no "create only" permission for contacts. The one it needs,
`https://www.googleapis.com/auth/contacts`, also covers editing and deleting. The limit to creating is this code, not
Google. An Apps Script web app would have needed the same permission and a public address, so the Worker calls the
People API itself.

- **Connect:** More, Settings, Google Contacts, Connect Google Contacts. The People API must be on in the Google Cloud
  project that owns Ember's sign-in. If it is off, Ember says so.
- **Take it back:** Google Account, Third-party apps and services, Ember. That list has one entry for Ember, so removing
  it can also sign out Gmail, Calendar and Drive.
- **Who:** the person who connected it is the only one who can add to it.

## Files

| File | Holds |
| --- | --- |
| `proxy/contacts.mjs` | Checking the fields, finding doubles, tickets, the create and the read-back |
| `proxy/cloudflare-worker.js` | `/api/contacts`, the separate sign-in, the owner object |
| `src/ember2/17-contacts.jsx` | What he can say, what a yes is, the state of the card |
| `src/ember2/66-contact-card.jsx` | The card and the Settings section |

`npm run test:contacts` runs the server against a stand-in Google, workerd with its real storage, the page's logic, then
the built page in a browser. Nothing in it is a real person.

## Limits

- Details in an email are not copied into the card. He says or types them.
- Name, one number, one email. No photo, address, company or label.
- If Google doesn't answer in time she says it is not clear, and "Look again" checks without creating.
