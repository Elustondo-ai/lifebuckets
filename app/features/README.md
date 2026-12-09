# User-facing features

Each child folder groups the React components and styles for one part of the product. A feature can contain several components.

- [Daily cycle](daily-cycle/README.md) draws the day: New day, Feel and the check-in, Plan, Do, Close and Closed, chosen by the day and phase stored in the tracker.
- [Life map](life-map/README.md) displays tracker rows for Plan and lets the user change a color or link a tracker.
- [Assistant](assistant/README.md) displays the chat and handles sending messages, starting a new conversation, and reconnecting.

The [routes](../routes/README.md) choose when to render each feature based on the URL and session state.
