# Six months of small, testable improvements

The current prototype records observations, compares attempts and exports local backups. These are proposed milestones for the next six months. Actual testing will shape the order.

| Month | Work | How to tell it's done |
| --- | --- | --- |
| 1 | Try the same short test on a second desktop browser and a physical phone. | Publish a compatibility table with browser versions, what worked and what still needs testing. |
| 2 | Let a tester add a game-specific checkpoint, such as opening a local save. | Open a v1 backup, add a step and export it without changing any old results. |
| 3 | Make comparisons easier to interpret when several conditions change together. | A reader can see changes in installation, build and network before interpreting the results. |
| 4 | Add a share preview with controls for hiding the device, file identity and notes. | An automated test can verify that the hidden values never appear in the report. |
| 5 | Add a German interface and check keyboard and screen-reader navigation. | Switch languages without changing stored values and complete a test using only a keyboard. |
| 6 | Prepare a tagged release and a short field guide based on feedback. | A new user can open the download offline, save an observation and transfer it to a second browser. |

## The first case I want to document

For *upjers Wonderland*, the first useful question is how far a particular installation gets without a connection. An installer alone can't tell me that. If an old device turns up, the priority is to preserve its existing data. Any public account should clearly separate personal recollection, file metadata and observations from a device.

The project can move forward even without that phone. Another game with a known offline mode is enough to test the journal itself.
