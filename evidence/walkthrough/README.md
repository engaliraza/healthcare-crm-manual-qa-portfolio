# Silent walkthrough

[walkthrough-RB-03.webm](walkthrough-RB-03.webm) shows one complete investigation in under a minute: test case RB-03, defect CTL-01, retest and control. The fault was built into a separate build on purpose. The steps were played by a script. The video has captions and no sound. On GitHub, choose *View raw* or *Download* and open the file in a browser.

The same steps as pictures:

**Start: What does the billing role really receive?**

![Start: What does the billing role really receive?](step-01.png)

**Prepare: A clinician sees the note with the marker text. So the text exists and can be searched for.**

![Prepare: A clinician sees the note with the marker text. So the text exists and can be searched for.](step-02.png)

**Step 1: The Billing User opens the same referral. No clinical notes on the screen. A quick check would stop here.**

![Step 1: The Billing User opens the same referral. No clinical notes on the screen. A quick check would stop here.](step-03.png)

**Step 2: The rule says: on any surface. The next surface is the export.**

![Step 2: The rule says: on any surface. The next surface is the export.](step-04.png)

**Step 3: The exported file contains a column clinical_notes with the marker. The screen hides what the file reveals.**

![Step 3: The exported file contains a column clinical_notes with the marker. The screen hides what the file reveals.](step-05.png)

**Report: Reproduced 3 of 3 times. File and pictures are attached to the report.**

![Report: Reproduced 3 of 3 times. File and pictures are attached to the report.](step-06.png)

**Retest: Same steps on the normal build: the column is gone and the marker is not in the file.**

![Retest: Same steps on the normal build: the column is gone and the marker is not in the file.](step-07.png)

**Control: Control: the clinician still receives the notes. So the check is able to find them.**

![Control: Control: the clinician still receives the notes. So the check is able to find them.](step-08.png)

**End: Recorded from the running application. No sound.**

![End: Recorded from the running application. No sound.](step-09.png)
