# Article alternatives acceptance

Use a disposable Article and a configured App Model. Open Explore alternatives in the Article header. The dialog should occupy a compact supporting surface without adding a Workspace tab.

1. Generate titles. Confirm the current title stays visible in a muted reference block. Duplicate and unchanged suggestions should be omitted. Select a suggestion, then use the single Use selected action. Close the dialog without applying and confirm nothing changed.
2. Generate openings. During generation, close the dialog and keep editing or navigate to another Article. Confirm late output never changes either Article.
   Generate again, select an opening, switch to Titles and back, and confirm the opening suggestions and selection remain. Check that the focused row has a complete border inside the scrolling area.
3. Generate again, then change the source writing while the dialog is open. Confirm Use selected becomes unavailable and regeneration is required.
4. Use an opening. Confirm the remaining body stays intact and History can recover the original writing, including previously unsaved edits. Use a discussion prompt and confirm it appears at the end.
5. Use a title and confirm only Article metadata changes. No title-history workflow is introduced.
6. Remove the App Model configuration, then retry generation. Confirm a useful error points to App Model settings and no raw provider error appears. Verify keyboard focus, Escape, narrow layout, and each installed language.

Provider quality and visual, keyboard, and screen-reader acceptance require manual review. Automated fixtures do not establish suggestion quality.
