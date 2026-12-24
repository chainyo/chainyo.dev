# Design

Use a static Astro page for the text and links.
Use one collection for blog posts. Use the file name as the permanent URL slug.
Keep the existing article URL. Use native HTML for code sections and the contents list.
Publish the static files in `dist` with Cloudflare Workers. Return HTTP 404 for missing pages.
Start the Web Audio loop at 5% volume when the browser permits playback.
If the browser blocks playback, wait for the play button. Pause the music when the visitor hides the page.
Keep the controls available as the visitor scrolls. Leave the contact links clear.
Show one speaker icon at rest. Show the volume control on hover, keyboard focus or touch.
Use one WebGL canvas for the terrain and particles.
Project the map texture onto the terrain from the initial camera position.
Use the same camera for the terrain and the markers.
Use the map coordinates to move the glow along the orange route. Keep Open source separate from the career route.
Use the scroll position to control the paint edge and the particles.
Keep the page usable if WebGL is unavailable.
Use the author's name as the home link. Show one sentence about his work on the painting.
Keep the company names on the map and timeline.
Use the scene height to calculate the scroll position. Exclude the timeline height.
Use links to the career entries and projects. Remove the chapter bar and dialogs.
Stop the animation when the scene is out of view.
Use the painting as the material for the head, coat, hand and compass.
Move the head and wrist about their joints. Keep the feather on the hat.
Move the clouds behind the arch and mountain ridge.
Keep the tree roots fixed. Move the crowns in the same wind at different times.
Use a sticky index after the map. Show the current entry and its links.
Use Roman numerals for the five sections. Group all company links under Experience.
Align the Tools link with the center of the logo banner.
End the index after the articles. Use the full page width for the footer painting.
Animate the scene while it is in view. Keep it still in reduced motion mode.
Show the email address and social profile links at the bottom of the painting.
Give each social icon an accessible name. Animate the flags and reflections on the water.
Show the recorded talk and dated article links after the personal projects.
Group contributions by organization. Link each package to its repository.
Show links to merged pull requests for Hugging Face and Tauri Pilot.
Show the project artwork next to the description of each personal project.
Keep a local copy of each star count for offline builds.
Use the work in each role as the subject of its painting.
Use the full width of the entry for each painting. Show only the company name as text when the entry is closed.
Open the entry on hover. Support touch and keyboard controls.
Open the applicable entry when a visitor selects a map marker or an index link.
