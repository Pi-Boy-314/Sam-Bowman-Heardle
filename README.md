# Sam Bowman Heardle

A daily music guessing game for Sam Bowman's songs, with a page of bonus games around it.

**Play it: https://sam-bowman-heardle.vercel.app**

Made by a fan. Not run by Sam Bowman. See also the [Matthew Parker Heardle](https://matthew-parker-heardle.vercel.app), made from the same code.

## What's in it

- **Today's song:** hear one second, then a little more with each try. Six tries, a new song every day at midnight Central Time.
- **Every day:** Backwards, Blurry Cover, Stems (drums first, then bass, then melody) and a hidden visitor to find.
- **Every week:** Connections, 16 songs to sort into 4 groups.
- **Any time:** Rapid, Original or Remix?, Sam or Matthew?, Blip, Mashup, Same Song, Call the Drop, Album Speedrun, Timeline, Odd One Out, Pairs, Broken Glass and Showdown.
- **Your sky:** every song you name becomes a star.
- Stats, streaks that forgive a missed day, results to share, and runs to send to a friend.

There are no accounts and no ads. Scores stay on the player's own device.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install         # once
npm run dev         # play it on this computer
npm test            # check the rules of every game
```

A fresh copy has no sound: the song clips are not on GitHub, because the music belongs to the artists. The [setup guide](docs/SETUP.md) explains how to add clips you have the rights to.

## Look after it

```bash
npm run songs       # see new releases (changes nothing)
npm run songs:add   # add them, with checked audio
npm run feedback    # read what players wrote
vercel --prod       # publish (the only way; pushing to GitHub publishes nothing)
```

## Make one for another artist

Please do. Start with [Making one for another artist](docs/SETUP.md#making-one-for-another-artist). Songs, names, links and dates are all in `src/settings/`.

## More

- [Setup guide](docs/SETUP.md): songs, sound, publishing, settings, fixing problems
- [About the project](docs/README.md): where everything is in the code
- [Design notes](docs/DESIGN.md): read these before changing a page or making a game

## Thanks

Built on [Heardle Base](https://github.com/s4pph1r3-dev/Heardle-Base) by S4PPH1R3, which was inspired by [Mario Heardle](https://ninjigalaxy.github.io/mario-heardle/). All music and album art belong to their owners.
