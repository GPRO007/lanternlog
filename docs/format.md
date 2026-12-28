# Lanternlog JSON v1

The same UTF-8 envelope is used for one record, a pair and a whole journal. A backup can contain up to 250 records. The importer accepts files up to 8 MiB.

```json
{
  "format": "lanternlog/1",
  "records": [
    {
      "title": "Moonpost",
      "version": "1.4.2",
      "date": "2026-03-08",
      "device": "Pixel 6a · Android 14",
      "setup": "fresh",
      "network": "offline",
      "results": {
        "launch": "pass",
        "menu": "pass",
        "play": "blocked",
        "resume": "unknown"
      },
      "notes": "The menu opened. New game asked for a connection.",
      "sha256": "",
      "bytes": null
    }
  ]
}
```

This example is fictional. All keys are required, even when their values are blank. Unknown fields and unsupported versions are rejected to prevent a partial import.

| Field | Accepted values |
| --- | --- |
| `title` | Required nonblank text, up to 100 UTF-16 code units |
| `version`, `device` | Text up to 60 and 120 units respectively. Empty means unknown. |
| `date` | Local calendar date of the observation or inventory entry, YYYY-MM-DD |
| `setup` | `fresh`, `existing`, `unknown` |
| `network` | `offline`, `online`, `unknown` |
| `results` | Exactly `launch`, `menu`, `play` and `resume`. Each takes `pass`, `blocked`, `unknown` or `na`. |
| `notes` | Plain text up to 2,000 units. Use LF for line breaks. |
| `sha256`, `bytes` | Lowercase 64-character hexadecimal SHA-256 and positive safe integer byte count, or empty string and null together |

Leading and trailing whitespace is trimmed from text inputs. Single-line fields reject tabs and line breaks. A file fingerprint describes the bytes selected by the tester. The app cannot verify that the identified file was the build used in a test.

## Import and comparison

Import validates the whole file first. It puts new records ahead of the current list in file order. Exact matches, including matches within one import, are skipped after normalization. An edited observation and its original are distinct records. Import never overwrites an entry by date.

Comparison matches trimmed, lowercased game titles. Title equality alone doesn't establish that two games are the same. Check the version and device information before drawing conclusions.

- Identical labels count as no change, including two untested results.
- A difference between `pass` and `blocked` counts as a changed outcome.
- Other differences concern test coverage. They don't imply that a feature broke or recovered.

The Markdown report is meant for reading. Use JSON for data transfer.
