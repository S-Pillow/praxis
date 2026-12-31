# LOUDFIELD: festival and event template

Open `index.html`, no server needed. Original Praxis code and artwork. Big Shoulders Display is included under the SIL Open Font License 1.1; keep `fonts/LICENSE-BIG-SHOULDERS.txt`.

Poster-scale type, three flat colours for each day, a timetable on one clock, and a personal plan that points out clashes.

**To adapt it:** change the three colours per day at the top of `styles.css`, then edit the lists in `index.html`. `data-from` and `data-to` are minutes after midnight; use more than 1440 for acts that end after midnight, and adjust `time()` in `app.js`. It suits a conference, film programme, sports day or school open day.

The plan stays in this browser only. Tickets are samples. Without JavaScript the full timetable is a readable list.
