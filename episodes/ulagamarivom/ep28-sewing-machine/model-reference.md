# Episode 28 · Realistic sewing machine reference

Use the Brother CS7000X as the physical reference for an original, unbranded domestic lockstitch machine. Match the body proportions, work area, and the location of the needle, needle plate, feed dogs, and drop-in bobbin cavity. Use the manufacturer’s close-ups for the geometry that the camera sees.

- [Brother product photos](https://www.brother-usa.com/p/sewing-embroidery/CS7000X?device=c)
- [Brother needle plate and bobbin race close-ups](https://support.brother.com/g/b/faqend.aspx?c=us&faqid=faqh00000095_020&lang=en&prod=hf_cs7000xeus)
- [Lockstitch formation sequence](https://www.govinfo.gov/content/pkg/GOVPUB-TD4-PURL-LPS101442/pdf/GOVPUB-TD4-PURL-LPS101442.pdf#page=147)

## Modeling and motion

- Shape the housing with molded curves, distinct panel seams, and subtle plastic texture. Use brushed or polished steel where the reference shows it, with fine machining marks on parts seen in macro.
- Model the needle eye, pointed hook, bobbin case, feed teeth, slotted plate, and screw heads as actual geometry. Keep the cover, needle, hook, bobbin, take-up lever, and feed dogs independently movable.
- Match the geometry in the full-machine shot and the opaque cutaway. Use a camera-side section of the free-arm housing to reveal the assembled mechanism, with the needle plate staying in frame as a spatial reference. The removed section is an editorial 3D cutaway.
- Use a woven cotton sleeve with thickness at the folded seam. In the slow close-up, show slack develop, the hook catch the loop, and the lever draw the red and blue threads tight. Use camera magnification for readability.

## Optional geometry tool

[Wrong Nebula’s Sculta](https://github.com/wrong-nebula/sculta) can author hard-surface geometry and export GLB. Evaluate it if the needle plate slots or curved hook need more precise geometry than the existing procedural tools can conveniently produce. Keep the moving pieces separately addressable and check the scale and alignment in the episode viewer. Use the shared Three.js pipeline for the scene and stitch motion, reusing the materials and post-processing setup from the JCB episode.

## Look review

Compare the full machine at three-quarter view against the manufacturer’s reference. Review a closed-up view of the needle plate and an open macro view of the hook and bobbin at phone size, so both the material detail and the thread path are visible.

## Cinematography throughout the Short

| Sequence | Camera, light and motion |
|---|---|
| Opening failure | Start tight on the sleeve already being pulled apart. Let the warm side light catch the cotton fibres as the red thread pulls free. Follow the movement into the machine’s presser foot. |
| From the needle to the hook | Start with the intact machine. As the red thread dips below the plate, track down the outside of the free arm. The opaque camera-side section slides toward the lens and briefly fills the frame. As its edge clears, continue the move into the bobbin cavity. Keep the needle, plate and fabric registered through the reveal. |
| Hook catches the loop | Move focus from the needle eye to the hook tip just before contact. Ease into slow motion as the loop opens. Time a narrow reflection to cross the hook as it turns. Both the tip and the thread stay sharp through contact. |
| Upper thread passes around the bobbin | Follow the red loop around the case in a short arc. Let the near edge of the case cross the frame to give the cavity depth. Hold the red and blue threads in focus when they cross. |
| Take-up and feed | Tilt upward with the red thread as the take-up lever rises. Cut on the pull to the seam cross-section, then drop to plate height for the feed teeth to lift and advance the cloth. Use the cloth edge as a foreground transition back to the exterior. |
| Final payoff | Ease back to a three-quarter view as the machine returns to full speed. Match-cut to the opening sleeve angle and repeat the same tug. Hold the finished seam long enough to see the cloth tighten and the stitching hold. |

Use a consistent warm window key and cool fill, gentle contact shadows, and highlights that follow the metal. Use shallow focus on approach shots, then deepen it for any contact or crossing that needs to be read on a phone. Time the cover slide, hook catch, thread pull and feed movement to distinct sounds. Review the full reveal at native 30 fps for solid section edges, continuous shadows, stable part alignment and readable thread contact.

The existing Three.js setup in engine/look.js already supplies tone mapping, soft shadows, ambient occlusion, depth of field and bloom. Use the official [materials](https://threejs.org/docs/pages/MeshStandardMaterial.html) and [post-processing](https://threejs.org/manual/en/post-processing.html) references for shot tuning.