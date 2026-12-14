# Days Since

The factory-floor safety sign, "It has been [ 4 ] days since the last accident", for the services developers live on. A home screen widget for the Claude app on iPhone and Android. When something breaks, your home screen resets to 0.

![The iPhone widget in its four sizes](preview/ios.png)

![The Android widget in its four sizes](preview/android.png)

The count drops to 0 and the sign turns red while a service is down. These two pictures are a test with made-up incidents, not a real outage:

![iPhone, simulated outage](preview/ios-outage-simulated.png)

![Android, simulated outage](preview/android-outage-simulated.png)

More pictures: [iPhone in dark mode](preview/ios-dark.png), [Android in dark mode](preview/android-dark.png), [Android in its smallest and tallest cells](preview/android-cells.png).

## Get it

**[Open in Claude with the prompt ready](https://claude.ai/new?q=Make%20me%20a%20home%20screen%20widget%20called%20Days%20Since.%20It%27s%20the%20factory-floor%20safety%20sign%2C%20%22It%20has%20been%20%5B%203%20%5D%20days%20since%20the%20last%20accident%22%2C%20for%20the%20services%20developers%20live%20on.%0A%0AServices%2C%20as%20a%20constant%20list%20at%20the%20top%20of%20the%20code%2C%20headline%20first%3A%20Claude%2C%20OpenAI%2C%20GitHub%2C%20Cloudflare.%0A%0AData%3A%20each%20one%27s%20public%20status%20page%2C%20no%20key.%20Fetch%20https%3A%2F%2F%3Chost%3E%2Fapi%2Fv2%2Fincidents.json%20from%20these%20hosts%3A%0A-%20Claude%3A%20tymt9n04zgry.statuspage.io%20%28the%20Statuspage%20address%20of%20status.claude.com.%20A%20widget%20can%27t%20reach%20claude.com%2C%20so%20read%20this%20one%20and%20link%20to%20it%29%0A-%20OpenAI%3A%20status.openai.com%0A-%20GitHub%3A%20www.githubstatus.com%0A-%20Cloudflare%3A%20www.cloudflarestatus.com%0AAlso%20fetch%20%2Fapi%2Fv2%2Fincidents%2Funresolved.json%20on%20the%20Claude%2C%20GitHub%20and%20Cloudflare%20hosts%20%28OpenAI%27s%20returns%20404%29%2C%20so%20an%20incident%20that%20has%20been%20open%20for%20weeks%20is%20still%20seen.%20The%20feeds%20only%20hold%20the%20newest%2025%20to%2050%20incidents%2C%20so%20keep%20the%20outages%20you%20have%20seen%20in%20the%20widget%27s%20state%20for%20120%20days.%20If%20one%20status%20page%20fails%2C%20keep%20its%20last%20reading%20and%20still%20show%20the%20others.%0A%0AWhat%20counts%20as%20an%20outage%3A%20an%20incident%20whose%20%22impact%22%20the%20vendor%20set%20to%20%22major%22%20or%20%22critical%22.%20The%20count%20is%20whole%20calendar%20days%2C%20in%20my%20time%20zone%2C%20since%20the%20last%20outage%20was%20marked%20resolved%20%28resolved_at%29.%20While%20an%20outage%20is%20unresolved%20the%20count%20is%200%2C%20the%20sign%20turns%20red%2C%20and%20a%20live%20timer%20shows%20how%20long%20it%20has%20been%20going%20%28from%20started_at%2C%20or%20created_at%20where%20there%20is%20none%29.%20An%20open%20%22minor%22%20incident%20only%20gets%20the%20quiet%20words%20%22minor%20issue%22.%20If%20a%20feed%20holds%20no%20outage%20at%20all%2C%20show%20the%20days%20that%20the%20feed%20covers%20with%20a%20%22%2B%22.%0A%0ALook%3A%20a%20flat%2C%20exact%20safety%20sign%20in%20green%20and%20white.%20The%20words%20%22It%20has%20been%22%2C%20the%20count%20in%20the%20sign%27s%20write-in%20number%20box%2C%20then%20%22days%20since%20Claude%22%20and%20when%20it%20was%20last%20down.%20Red%20only%20while%20something%20is%20down.%20Service%20names%20as%20plain%20words%3A%20no%20logos%2C%20no%20brand%20colors.%0A%0ASizes%3A%20the%20smallest%20shows%20the%20headline%20service%27s%20count%20and%20state.%20The%20next%20size%20adds%20the%20other%20services%20with%20their%20counts.%20The%20largest%20adds%20a%20row%20of%2030%20dots%20for%20each%20service%2C%20one%20per%20day%2C%20marked%20on%20days%20with%20an%20outage%2C%20and%20where%20there%20is%20room%20each%20service%27s%20current%20run%20against%20its%20longest%20clean%20run.%0A%0ATapping%20a%20service%20opens%20its%20status%20page%2C%20or%20the%20incident%27s%20own%20page%20%28%3Cpage%3E%2Fincidents%2F%3Cid%3E%29%20while%20it%20is%20down.%20The%20count%20goes%20up%20at%20local%20midnight%20without%20a%20reload.%20Refresh%20about%20every%2015%20minutes%2C%20with%20a%20refresh%20button%20on%20every%20size%20above%20the%20smallest.)** – one tap opens a new chat with the prompt filled in. Send it, then add the widget from the card Claude returns.

You need Claude Pro, Max or Ultra, the newest Claude app, and an iPhone or iPad on iOS 26.4 or later, or a phone on Android 12 or later. Widgets in the Claude app are in beta.

Or paste this into Claude yourself and it builds the widget for your phone:

```text
Make me a home screen widget called Days Since. It's the factory-floor safety sign, "It has been [ 3 ] days since the last accident", for the services developers live on.

Services, as a constant list at the top of the code, headline first: Claude, OpenAI, GitHub, Cloudflare.

Data: each one's public status page, no key. Fetch https://<host>/api/v2/incidents.json from these hosts:
- Claude: tymt9n04zgry.statuspage.io (the Statuspage address of status.claude.com. A widget can't reach claude.com, so read this one and link to it)
- OpenAI: status.openai.com
- GitHub: www.githubstatus.com
- Cloudflare: www.cloudflarestatus.com
Also fetch /api/v2/incidents/unresolved.json on the Claude, GitHub and Cloudflare hosts (OpenAI's returns 404), so an incident that has been open for weeks is still seen. The feeds only hold the newest 25 to 50 incidents, so keep the outages you have seen in the widget's state for 120 days. If one status page fails, keep its last reading and still show the others.

What counts as an outage: an incident whose "impact" the vendor set to "major" or "critical". The count is whole calendar days, in my time zone, since the last outage was marked resolved (resolved_at). While an outage is unresolved the count is 0, the sign turns red, and a live timer shows how long it has been going (from started_at, or created_at where there is none). An open "minor" incident only gets the quiet words "minor issue". If a feed holds no outage at all, show the days that the feed covers with a "+".

Look: a flat, exact safety sign in green and white. The words "It has been", the count in the sign's write-in number box, then "days since Claude" and when it was last down. Red only while something is down. Service names as plain words: no logos, no brand colors.

Sizes: the smallest shows the headline service's count and state. The next size adds the other services with their counts. The largest adds a row of 30 dots for each service, one per day, marked on days with an outage, and where there is room each service's current run against its longest clean run.

Tapping a service opens its status page, or the incident's own page (<page>/incidents/<id>) while it is down. The count goes up at local midnight without a reload. Refresh about every 15 minutes, with a refresh button on every size above the smallest.
```

Claude writes its own widget from the prompt, so yours can differ in details from the pictures. The source of the pictured widgets is in [`ios/`](ios) and [`android/`](android): `widget.js` is the widget, `widget.json` its name, hosts and update plan, `look.json` the design ideas it was picked from.

## Services and feeds

Each service is read from its public status page. No key, no account. Sizes are what the feeds returned on 2026-12-14; a widget's fetch stops at 512 KB.

| Row | Host that the widget reads | `/api/v2/incidents.json` | `/api/v2/incidents/unresolved.json` |
| --- | --- | --- | --- |
| Claude | `tymt9n04zgry.statuspage.io` | 196 KB, 50 incidents | 157 bytes |
| OpenAI | `status.openai.com` | 40 KB, 25 incidents | not there (404) |
| GitHub | `www.githubstatus.com` | 299 KB, 50 incidents | 160 bytes |
| Cloudflare | `www.cloudflarestatus.com` | 110 KB, 50 incidents | 2.8 KB |

Two things that look odd and are on purpose:

- **Claude's host.** Widgets cannot fetch from `claude.com`, and the Android builder refuses links to it too. `status.claude.com` is a Statuspage page, and Statuspage serves the same page and the same JSON at `<page id>.statuspage.io`. The widget reads that address and opens it on a tap. The incident ids matched when checked.
- **"OpenAI", not "ChatGPT".** `status.openai.com` is one page for the API, ChatGPT and the rest, and its incidents do not say which product they hit in a form the widget could rely on. The row is named after the page it reads. It is one word in the list if you want it to say ChatGPT.

## What counts as an outage

- An outage is an incident whose `impact` the vendor itself set to `major` or `critical`.
- The count is whole calendar days, in your phone's time zone, since the last outage was marked resolved (`resolved_at`). It is days on the calendar, not 24-hour periods.
- While an outage is unresolved the count is 0, the sign is red, and a timer runs from the incident's `started_at` (`created_at` where the page gives none). After a day the timer becomes a count of days.
- An open `minor` incident does not reset anything. Its row says "minor issue".
- The feeds hold only the newest 25 to 50 incidents. On the day checked, Cloudflare's 50 reached back 16 days. So the widget keeps each outage it has seen in its own state for 120 days, and it also reads the list of unresolved incidents, which catches one that has been open for longer than the feed reaches.
- If no outage is on record for a service, the count is the number of days the feed covers, with a "+".
- The dots are the last 30 local days, one each, marked when an outage touched that day. Days before the feed starts are drawn fainter.
- "Run against the record" is the current run beside the longest clean run in what the widget has seen.

## Swap in other services

Change the `SERVICES` list at the top of `widget.js` (name, feed host, page that a tap opens, and whether the host answers `incidents/unresolved.json`), and put the host into `"hosts"` in `widget.json`. Or change the names and hosts in the prompt and let Claude build it.

A service works if its status page answers `/api/v2/incidents.json` in the Statuspage shape, with `impact`, `created_at` and `resolved_at` on each incident. Check first:

```sh
curl -sL -o /dev/null -w "%{http_code} %{url_effective} %{size_download} bytes\n" https://<host>/api/v2/incidents.json
```

The host in the list must be the one that answers after redirects, and the reply must stay under 512 KB.

## Honest limits

- It shows what each vendor's status page admits. If a vendor never marks an incident major or critical, the count does not reset, whatever your own afternoon was like.
- Widgets update on the phone's schedule. This one asks every 15 minutes; iOS grants that every 15 to 60 minutes, and Android can be later still and waits under Battery Saver. So the sign can lag the status page.
- The history goes only as far back as the feed, plus what the widget has seen since you added it.
- Both widgets passed the checks of Claude's widget builders, which work the layout out on a computer. Nothing here was measured on a phone. The red state was checked with made-up incidents only. A tinted iPhone Home Screen was not rendered.

## License

MIT, see [LICENSE](LICENSE). Not affiliated with Anthropic, OpenAI, GitHub or Cloudflare; their names only label their own public status pages.
