# @bitrate/ncs-parser

A web scraper that gives API-like access to the NoCopyrightSounds (NCS) website. It is a private workspace fork of `nocopyrightsounds-api`. Today `@bitrate/api` uses it only in its seeders (`src/infra/seeds/`), to import NCS tracks into a dev database.

## Features

-   Listing all Songs
-   Searching (using the search from the website)
-   Getting artist info

## Import

```js
//module (recommended)
import ncs from '@bitrate/ncs-parser'

//CommonJS
const ncs = require('@bitrate/ncs-parser')
```

Add it to a workspace with `"@bitrate/ncs-parser": "workspace:*"` and build it first (`pnpm --filter @bitrate/ncs-parser build`). The API's `start:dev` runs that build for you. The package entry is `dist/`, not `src/`.

### Typescript

Don't forget to set `esModuleInterop` to `true`

## Examples

**Top level await is only available with es modules in NodeJS.**

### Get all songs from the first page in the music library

```js
import ncs from '@bitrate/ncs-parser'

const songs = await ncs.getSongs(/* page here */)

// use the songs here
console.log(songs)
```

### Get all songs from the first page of house songs

```js
import ncs from '@bitrate/ncs-parser'

const results = await ncs.search(
    {
        // filter
        genre: ncs.Genre.House
    }
    /* page here */
)

// use the results here
console.log(results)
```

### Get artist info

```js
import ncs from '@bitrate/ncs-parser'

const artistInfo = await ncs.getArtistInfo(/* artist url here (/artist/760/srikar) */)

// use the artistinfo info here
console.log(artistInfo)
```

### Download the newest song

```js
import ncs from '@bitrate/ncs-parser'
import axios from 'axios'
import fs from 'fs/promises'

// getting the newest 20 songs (20 songs = 1 page)
const songs = await ncs.getSongs()

const newestSong = songs[0]
const audioUrl = newestSong.download.regular

if (!audioUrl) throw "This Song doesn't have a regular (non instrumental) version!"

// downloading audio
const { data: audioFile } = await axios.get(audioUrl, {
    responseType: 'arraybuffer'
})

await fs.writeFile(`${newestSong.name}.mp3`, audioFile)
```

## Scripts

```bash
pnpm --filter @bitrate/ncs-parser build        # dist/cjs + dist/esm
pnpm --filter @bitrate/ncs-parser check-types
pnpm --filter @bitrate/ncs-parser test         # smoke script: live requests to the NCS site, not an assertion suite
pnpm --filter @bitrate/ncs-parser format       # Biome
```
