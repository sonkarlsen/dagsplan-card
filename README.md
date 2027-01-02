# Dagsplan

A Home Assistant card for calendars and to-do lists, made for phones and at home on tablets. It fills its own page, follows your theme and has a visual editor for everything.

![Agenda, three days, week and month in a light theme](docs/light.png)
![Agenda, three days, week and lists in a dark theme](docs/dark.png)
![A tablet in landscape: seven days and week, with the lists beside the calendar](docs/tablet.png)

*The events, tasks and faces in the images are invented. The theme is [Nordslate](https://github.com/sonkarlsen/Nordslate).*

## Features

- **Agenda, Day, Week, Month and Lists** as tabs. Hide the ones you don't use.
- **One to three days** in Day on a phone, and up to seven on a tablet. You choose under *Show and hide* in the card, and the choice is remembered on that device.
- **Lists beside the calendar** on a tablet in landscape, whichever calendar tab is open. They follow the person you have chosen.
- **Lanes** group calendars and lists for a person, or under a name you choose. Week shows the lanes side by side.
- **Follows the logged-in user.** Agenda opens on the person who is logged in. You choose which other tabs should do the same.
- **Tasks for a person.** Give a whole list to a lane, or a single task to one or more people.
- **Add, change and delete** events and tasks from the card, including repeating events, where the calendar or list allows it. See [Changing events](#changing-events).
- **Repeating tasks.** Every day, week, other week, month or year. See [Repeating tasks](#repeating-tasks).
- **Subtasks** you can check off one by one. See [Subtasks](#subtasks).
- **Search, weather, overdue tasks** and suggestions for things you have had on the list before.
- **Works under a navbar.** The card runs down behind a bar such as [Navbar Card](https://github.com/joseluis9595/lovelace-navbar-card), and the content stops above it.
- Norwegian and English.

## Installation

You need Home Assistant 2026.11 or newer. The card is tested on 2026.12.

### Marketplace (recommended)

1. Go to **Settings > Marketplace** and choose **Add from link**.
2. Paste `https://github.com/sonkarlsen/dagsplan-card`. Select **Dashboard** if you're asked for the type.
3. Install it and refresh the browser. In the companion app, use **Settings > Companion app > Debugging > Reset frontend cache**.

### Manual

Copy `dist/dagsplan-card.js` to `/config/www/`, and add `/local/dagsplan-card.js` as a **JavaScript module** under **Settings > Dashboards > Resources**.

## Setup

1. Make a new view of the type **Panel (single card)**.
2. Add the card **Dagsplan** and choose calendars and lists in the editor.
3. Add a lane for each person, if you want lanes.

If you use a navbar, put both cards in a **Vertical stack** in the panel view, or use a **Sections** view.

### Lanes

A lane is linked to a person in Home Assistant, or has a name of its own. The person gives the lane its name and picture, and lets the card recognise who is logged in. For that, the person must be linked to a user under **Settings > People**. An icon you choose replaces the picture.

A calendar can be in several lanes. Calendars and lists outside every lane are shown to everyone, and gathered under *Other* in Week. Turn on **Always show** for a lane such as *Family*, so it is included when only one person is shown.

### Changing events

The card can change and delete an event when the calendar's integration in Home Assistant supports it. Local Calendar does. In Home Assistant 2026.12, CalDAV (which is used for iCloud) can only add events. The card then says so on the event, and the buttons appear by themselves if the integration gets support.

An event shown once, but found in several calendars, is changed and deleted in all of those calendars. The card names them before it deletes.

### Tasks for a person

Open a task and choose under **Who**, or type `@Name` when you add it. Home Assistant has no field for this, so the card saves `@Name` in the task's notes, or in the title when the list has no notes. The name is therefore visible if you open the list in another app.

### Subtasks

Open a task and write them under **Subtasks**. Paste several lines to add one for each. Tap the count beside the task, such as `2/6`, to see them and check them off. You check off the task itself when you are finished. If it repeats, the subtasks start unchecked the next time.

The list must support notes, as Local to-do does. Home Assistant has no field for subtasks, so the card saves them as a checklist in the notes, such as `- [ ] Bathroom`. You can write the lines yourself, for instance from an automation.

### Repeating tasks

Open a task and choose under **Repeats**. When you check it off, the same task gets its next due date, and keeps its notes and people. It does not go to *Completed*.

- The next date is counted from the due date, not from the day you did it. A task for every other Thursday stays on those Thursdays, whether it is done early or late. Rounds that have passed are skipped.
- Two tasks in a list can have the same name and different dates.
- If a task is checked off somewhere else, such as in Home Assistant's own list or by voice, the card gives it a new date after five seconds. This happens the next time someone has the card open, and requires that the completed task hasn't been removed from the list.

The list must support due dates and notes, as Local to-do does. Home Assistant has no field for repeating, so the card saves the rule as a line in the notes, such as `🔁 every 2 weeks`. You can write the line yourself, for instance from an automation: `🔁 every day`, `🔁 every 3 weeks`, `🔁 every month`. The task needs a due date to count from.

## Example

```yaml
type: custom:dagsplan-card
calendars:
  - entity: calendar.jonas
    color: blue
  - entity: calendar.ida
    color: purple
  - entity: calendar.family
todo_lists:
  - entity: todo.shopping
  - entity: todo.chores
lanes:
  - person: person.jonas
    calendars:
      - calendar.jonas
  - person: person.ida
    calendars:
      - calendar.ida
  - name: Family
    icon: mdi:home-outline
    calendars:
      - calendar.family
    todo_lists:
      - todo.shopping
      - todo.chores
    always: true
weather_entity: weather.home
```

## Options

Everything can be set in the visual editor.

| Option | Default | Description |
| --- | --- | --- |
| `calendars` | | List of `entity`, with optional `name` and `color` |
| `todo_lists` | | List of `entity`, with optional `name`, `color`, `icon` and `show_in_calendar` |
| `lanes` | | List with `person`, `name`, `icon`, `color`, `calendars`, `todo_lists` and `always` |
| `follow_user` | `[agenda]` | Tabs that open on the logged-in user |
| `lane_views` | `[week]` | Tabs that show lanes side by side: `week`, `day` |
| `views` | all | `agenda`, `day`, `week`, `month`, `lists` |
| `start_view` | `agenda` | The tab the card opens on |
| `title` | | Heading above the toolbar |
| `weather_entity` | | Daily forecast next to the dates |
| `event_style` | `block` | `block` or `line` |
| `density` | `comfortable` | `comfortable` or `compact` |
| `days_to_show` | `14` | Days Agenda loads at a time |
| `show_empty_days` | `false` | Show days without plans in Agenda |
| `show_week_numbers` | `true` | |
| `day_start_hour` | `7` | Where Day starts when nothing is earlier |
| `multiday` | `every` | Show long events on `every` day or only the `first` |
| `past_events` | `dim` | `dim`, `show` or `hide` |
| `merge_duplicates` | `true` | Merge identical events from several calendars |
| `show_end_time`, `show_location`, `show_countdown`, `show_progress` | `true` | Details on events |
| `show_calendar_name` | `false` | |
| `lists_beside` | `true` | Show the lists beside the calendar when the card is at least 800 pixels wide and the screen is in landscape |
| `todo_sort` | `none` | `none`, `alpha` or `due` |
| `show_completed`, `show_suggestions` | `true` | |
| `allow_edit` | `true` | Allow adding and changing from the card |
| `height` | `full` | `full` fills the screen, `auto` follows the content |
| `bottom_space` | `0` | Extra space at the bottom, in pixels. Space for a navbar is found automatically |
| `haptics` | `true` | Vibrate on tap in the companion app |

## Development

```sh
npm install
npm test
npm run build
```

The build writes `dist/dagsplan-card.js`, which is checked in so that Marketplace can install it.

## Credits

The idea of lanes comes from [Calendar Card Pro](https://github.com/alexpfau/calendar-card-pro). Dagsplan is written from scratch and shares no code with it.

## Licence

[MIT](LICENSE). The built file includes [Lit](https://lit.dev) (BSD-3-Clause) and icons from [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache 2.0).
