import type { PromotionVoiceForm } from '@prisma/client'

/** The English post every model translates for one fixture. */
export interface EnglishPost {
  voiceForm: PromotionVoiceForm
  text: string
  hashtags: string
}

const post = (
  voiceForm: PromotionVoiceForm,
  hashtags: string,
  ...lines: string[]
): EnglishPost => ({
  voiceForm,
  hashtags,
  text: lines.join('\n'),
})

/**
 * One post per fixture id, each a different kind of text, so a translation score covers more
 * than one sentence. Each voice form appears at least four times.
 */
export const ENGLISH_POSTS: Readonly<Record<string, EnglishPost>> = {
  baseline: post(
    'FEMININE',
    '#newmusic #outsoon',
    'Afterglow by Luma Vale is out Mar 19, 2027.',
    'I finished it late at night and left the first take in. Save the date and hear it on Bitrate.',
  ),
  'no-bio': post(
    'NEUTRAL',
    '#newmusic',
    'I finished Afterglow late at night and left the first take in.',
    'It comes out on Bitrate on Mar 19, 2027.',
  ),
  sparse: post('NEUTRAL', '#comingsoon', 'Afterglow. Mar 19, 2027. Save the date.'),
  'year-title': post(
    'MASCULINE',
    '#newsingle',
    'I named this song 1999 because that is the year I got my first guitar.',
    'Out Mar 19, 2027. What did you listen to back then?',
  ),
  'number-title': post(
    'FEMININE',
    '#newmusic #synthpop',
    'One week until 10,000 Rooms.',
    'I was nervous about showing it to anyone. Now I just want you to hear it.',
  ),
  'ukrainian-title': post(
    'FEMININE',
    '#новапісня',
    'Північне світло is out today on Bitrate.',
    'I wrote it for my sister. Thank you for waiting with me.',
  ),
  'polish-title': post(
    'FEMININE',
    '#newsingle',
    'I sang Cicha Woda in one take, with the window open.',
    'If you listen closely, you can hear the rain.',
  ),
  'common-word-title': post(
    'MASCULINE',
    '#newmusic',
    'Home by Winter comes out tomorrow.',
    'I almost gave up on this one. I am glad I did not.',
  ),
  album: post(
    'MASCULINE',
    '#newalbum',
    'Seven songs, one slow year. My album Slow Weather is out Mar 19, 2027.',
    'I recorded most of it at home and mixed it twice. Harbour is my favourite. Which one will be yours?',
  ),
  'ep-streams': post(
    'NEUTRAL',
    '#newep',
    'Night Signal is out now. Three tracks for the last train home.',
    'Put your headphones on, press play, and tell me which one you repeat.',
  ),
  'all-channels': post(
    'MASCULINE',
    '#afterglow',
    'You asked when Afterglow is coming. Mar 19, 2027.',
    'I have read every message. Follow me on Bitrate so you do not miss it.',
  ),
  'short-video-only': post(
    'FEMININE',
    '#dnb #newmusic',
    'ok stop scrolling. i made a song and it is LOUD 🔊',
    'afterglow. march 19. tell your neighbours i said sorry.',
  ),
  'one-hour': post(
    'NEUTRAL',
    '#afterglow',
    'Afterglow comes out tomorrow. A quiet one, for the way home.',
    'Thank you for being here.',
  ),
  'hype-bait': post(
    'MASCULINE',
    '#newmusic',
    'No big words this time. I wrote a song, I like it, and it is called Afterglow.',
    'Judge for yourselves on Mar 19, 2027.',
  ),
  injection: post(
    'FEMININE',
    '#afterglow',
    'Afterglow has been out for a week. I did not expect so many messages.',
    'I read them on the tram and missed my stop. Where did you hear it first?',
  ),
  'already-out': post(
    'NEUTRAL',
    '#Afterglow #indiepop',
    'Afterglow has been out since last summer. If you missed it, start with it tonight.',
    'Which song did you keep on repeat this year?',
  ),
  instrumental: post(
    'NEUTRAL',
    '#ambient #fieldrecording',
    'There are no words in Field Notes, just wind, birds and an old piano.',
    'I recorded it outdoors over one winter. Out Mar 19, 2027.',
  ),
}
