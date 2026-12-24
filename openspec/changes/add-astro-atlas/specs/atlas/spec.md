## ADDED Requirements

### Requirement: Homepage transition
The homepage SHALL show the painting first and use scroll position to reveal the 3D map.

#### Scenario: Load the painting
- **WHEN** the visitor waits for the full painting
- **THEN** the page shows a small preview and a compass
- **AND** the visitor can use the navigation.

#### Scenario: Keep the preview
- **WHEN** the browser cannot load the full painting
- **THEN** the page hides the compass and keeps the preview.

#### Scenario: Reverse the transition
- **WHEN** a visitor scrolls to the map and back to the top
- **THEN** the painting returns and the title stays readable.

### Requirement: Static view
The homepage SHALL keep the text and navigation available without motion.

#### Scenario: Reduced motion
- **WHEN** the visitor selects reduced motion
- **THEN** the visitor can see both views without the particle animation.

### Requirement: Career timeline
The homepage SHALL show the full set of career markers on the map and the timeline after the map.

#### Scenario: View the painting
- **WHEN** a visitor opens the homepage
- **THEN** the painting shows movement in the sky and near the cartographer if motion is enabled
- **AND** the painting has no company names or chapter controls.

#### Scenario: Read a career entry
- **WHEN** a visitor selects a marker on the map
- **THEN** the page scrolls to the applicable entry without a dialog.

#### Scenario: View the career route
- **WHEN** a visitor stops scrolling on the map
- **THEN** the lava continues to flow down the career route if motion is enabled
- **AND** small points of light rise and fade above the terrain if motion is enabled
- **AND** the Open source marker links to the contributions without a line to an employer.

### Requirement: Painting and section index
The homepage SHALL animate the cartographer and clouds and show an index after the atlas.

#### Scenario: Watch the painting
- **WHEN** a visitor stays on the painting with motion enabled
- **THEN** the cartographer moves his head and drawing hand
- **AND** the clouds move across the sky and the trees sway in the wind.

#### Scenario: Navigate the timeline
- **WHEN** a visitor selects an index link
- **THEN** the page shows the applicable role or project group and identifies the current entry.

#### Scenario: Identify a company
- **WHEN** a visitor reads the timeline
- **THEN** each closed entry shows the company name over its painting
- **AND** each entry has a different painting that illustrates the work.

#### Scenario: Open a career entry
- **WHEN** a visitor hovers over an entry or selects the company name
- **THEN** the entry expands to show the company logo, dates, role and description
- **AND** the other entries stay closed.

### Requirement: Selected work
The homepage SHALL show the project logos, GitHub star counts and the author's work.

#### Scenario: Check a contribution
- **WHEN** a visitor opens the open source section
- **THEN** the visitor can read a summary and open each repository
- **AND** the Kubeply and Wordcab groups show no pull request counts or links to pull requests
- **AND** the other groups include links to merged pull requests.

#### Scenario: View the tools
- **WHEN** a visitor selects Tools in the section index
- **THEN** the banner appears between the contributions and the personal projects
- **AND** the top row moves to the left and the bottom row moves to the right
- **AND** a tooltip shows the tool name when the visitor points to a logo
- **AND** the rows stop on hover or keyboard focus
- **AND** the rows stay still if the visitor selects reduced motion.

#### Scenario: Inspect a personal project
- **WHEN** a visitor selects a personal project
- **THEN** the link opens the applicable GitHub repository.

#### Scenario: Find writing and talks
- **WHEN** a visitor selects Writing & talks in the section index
- **THEN** the visitor can open the recording on YouTube and each article at its original publication.

### Requirement: Epilogue
The homepage SHALL end with a contact footer that spans the full page width below the section index.

#### Scenario: Contact the author
- **WHEN** a visitor reaches the footer
- **THEN** the visitor can open an email draft or a profile on GitHub, X or LinkedIn
- **AND** each social link shows only its icon and has an accessible name.

#### Scenario: Watch the valley
- **WHEN** the footer painting is in view
- **THEN** the flags move and the river reflects light continuously without visitor input or controls
- **AND** the scene stays still if the visitor selects reduced motion.

### Requirement: Background music
The homepage SHALL let visitors play, pause and adjust the volume of a music loop.

#### Scenario: Start music
- **WHEN** a visitor opens the homepage
- **THEN** the music starts at 5% volume if the browser permits playback
- **AND** if the browser blocks playback, only the play button starts the music.

#### Scenario: Leave the page
- **WHEN** the visitor leaves the homepage or hides the tab
- **THEN** the music stops until the visitor selects play.

#### Scenario: Keep music paused
- **WHEN** a visitor pauses the music and continues to use the page
- **THEN** the music stays paused until the visitor selects play.

#### Scenario: Control playback
- **WHEN** music plays
- **THEN** it repeats without a pause at the end
- **AND** the visitor can change the volume, pause and resume as they read the page.

#### Scenario: Adjust volume
- **WHEN** a visitor hovers over the speaker, uses the keyboard to focus it or taps it
- **THEN** the volume control appears next to the speaker
- **AND** only the speaker shows when the controls are idle.
