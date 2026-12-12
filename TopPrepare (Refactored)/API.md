# Backend contract

`js/api/client.js` is the only file that calls the backend. Leave `window.API_BASE` empty to use the in-browser mock (`js/api/mock.js`), or set it before `main.js` loads:

```html
<script>window.API_BASE = 'http://localhost:3000';</script>
<script type="module" src="js/main.js"></script>
```

Requests send cookies (`credentials: 'include'`), so use same-origin hosting or CORS with an explicit origin and `Access-Control-Allow-Credentials: true`.

## Endpoints

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/leaderboard` | none | object shaped like `js/data/leaderboard.js` |
| GET | `/api/workbooks` | none | object shaped like `js/data/workbooks.js` |
| GET | `/api/groups` | none | object shaped like `js/data/groups.js` |
| GET | `/api/mocks` | none | object shaped like `js/data/mocks.js` |
| GET | `/api/analytics` | none | Analytics (below)
| GET | `/api/mentor/overview` | none | Overview (below) |
| POST | `/api/mentor/bookings` | `{ windowId, start, duration, focus, topic }` | Overview |
| POST | `/api/mentor/sessions/:id/cancel` | `{ reason, note }` | Overview |
| POST | `/api/mentor/sessions/:id/confirm` | none | Overview |

`start` is minutes since midnight. `duration` is 30 or 60.

Every change answers with the fresh Overview, so the page never guesses the new state.

## Overview

```json
{
  "serverNow": 1796472000000,
  "quotas": { "math-oh": { "used": 30, "max": 120 }, "crit-oh": { "used": 0, "max": 120 } },
  "days": [
    { "dayLabel": "Sunday, December 06", "windows": [
      { "id": "w-sun-1", "type": "Office Hours", "subjectKey": "crit", "quotaKey": "crit-oh",
        "windowTime": "10:00–21:00",
        "blocks": [[600, 900], [1080, 1110]],
        "bookings": [{ "id": "booked-1", "start": 600, "end": 630 }] }
    ] }
  ],
  "upcoming": [
    { "id": "booked-1", "windowId": "w-sun-1", "quotaKey": "crit-oh", "type": "Office Hours", "subjectKey": "crit",
      "mentor": "Diana Yorke", "date": "December 06", "time": "10:00–10:30", "duration": 30, "startAt": 1796540400000 }
  ],
  "past": [
    { "id": "past-1", "type": "Office Hours", "subjectKey": "crit", "mentor": "Diana Yorke",
      "date": "Tue, Nov 17", "time": "15:00–15:30", "duration": 30, "confirmed": false }
  ]
}
```

## Analytics

```json
{
  "activity": { "platformMinutes": 767, "drills": { "done": 7, "goal": 7 }, "officeHours": { "done": 0, "goal": 1 } },
  "accuracy": 98.5, "streakDays": 28, "scoreMax": 120, "paceLimit": 120,
  "pacing": { "math": { "perQuestion": 84, "slowestTag": "Parametric Roots", "slowestSeconds": 118 } },
  "savedQuestions": [ { "id": "sq-1", "subjectKey": "crit", "topic": "Parallel Reasoning", "source": "CT Pre-Mock Test #04 · Q8", "savedOn": "2026-11-13" } ],
  "attendance": { "math": { "label": "Math · MG-14", "present": 20, "total": 20 } },
  "mocks": {
    "math": { "label": "Math", "fullTotal": 4, "points": [
      { "title": "Math Pre-Mock Test #01", "kind": "pre", "score": 52, "raw": 14, "questions": 30, "date": "Oct 24", "iso": "2026-10-24" }
    ] }
  }
}
```

`points` hold completed mocks only, oldest first: pre-mocks, then full mocks.

## Errors

Refuse a request with a 4xx status and `{ "error": "message the student can read" }`. The page shows the message and reloads the overview.

## Rules the server must enforce

The browser only decides what to show. The server decides what is allowed:

- Only open time inside a window's `blocks` can be booked (blocks minus existing bookings), on a 30 minute step.
- A student's used minutes in a quota may not pass `max`.
- Cancelling reopens the time. Minutes return to the quota only when the session starts at least 24 hours away, measured with the server clock. Store the cancellation reason.
- Only past sessions can be confirmed.

## Not wired yet

- The screenshot picked in the booking menu is not sent. It needs a `multipart/form-data` upload.
- Login. The student id must come from the session, never from the page.
- Starting, reviewing and retaking a mock. The buttons only show a message for now.