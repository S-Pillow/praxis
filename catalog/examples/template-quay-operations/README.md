# QUAY: operations dashboard template

Open `index.html`, no server needed. Original Praxis code, no dependencies.

A restrained working screen: a timeline of who is where, the same records in a sortable table, and a detail panel. Selecting a record in either place selects it in both.

**To adapt it:** change the tokens at the top of `styles.css`, then replace the table rows. The table is the only copy of the data; `app.js` draws the timeline from each row's `data-start` and `data-hours`, counted from the hour in `FROM` and `NOW`. Berths can become rooms, crews, machines or beds. Without JavaScript the table and handover list remain.

The clock and headline figures are fixed sample values. There is no live data, sign-in or saving.
