// Fictional observations for the in-app walkthrough. Kept outside user storage.
'use strict';

const examples = [
  {
    title: 'Moonpost',
    version: '1.4.2',
    date: '2026-03-08',
    device: 'Pixel 6a · Android 14',
    setup: 'fresh',
    network: 'offline',
    results: {launch: 'pass', menu: 'pass', play: 'blocked', resume: 'unknown'},
    notes: 'I switched on airplane mode before the first launch. The menu opened, but tapping New game brought up “Connect to continue.” I waited 30 seconds and tried once more.',
    sha256: '',
    bytes: null,
  },
  {
    title: 'Moonpost',
    version: '1.4.2',
    date: '2026-03-07',
    device: 'Pixel 6a · Android 14',
    setup: 'existing',
    network: 'offline',
    results: {launch: 'pass', menu: 'pass', play: 'pass', resume: 'pass'},
    notes: 'This phone already had a save. With Wi-Fi and mobile data off, I delivered a letter, closed the game and reopened it. The letter was still in the delivered pile.',
    sha256: '',
    bytes: null,
  },
];

if (typeof module !== 'undefined') module.exports = examples;
