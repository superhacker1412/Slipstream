# Slipstream · credits and usage

## Vehicles

- [2014 Ferrari LaFerrari by Ddiaz Design](https://sketchfab.com/3d-models/2014-ferrari-laferrari-8b46fa49718647de846387ef4c1e95b3). User-supplied model. Its [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) terms apply to the adapted vehicle, including its regrouped geometry, materials, lamps, runtime plate and running gear. [Attribution](assets/player/CREDITS.txt). This build is intended for noncommercial use.
- Two data files were generated locally from the adapted LaFerrari under the same license. [traceBuild.mjs](tools/traceBuild.mjs) packs its exterior geometry into `shell.bvh` for reflections. [coachAO.py](tools/coachAO.py) uses Blender 4.5 to bake per-vertex ambient visibility into `coach.ao`. [Build instructions](SPEC.md).
- [Toyota Altezza SXE10 BDB by takeover](https://sketchfab.com/3d-models/toyota-altezza-sxe10-bdb-gamerender-ready-c4c34ef6a690489a9db7c76f4d2fb544) and [Zhiguli Soviet Cars by spacelynxcanfly](https://sketchfab.com/3d-models/zhiguli-soviet-cars-7c3f4bee5d37401d853d2206dc7859fc). Both are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Adaptations and author links](assets/traffic/CREDITS.txt).
- Brand names and badges belong to their respective owners. No sponsorship or endorsement is implied.

## Scenery and sound

- [Poly Haven](https://polyhaven.com/) supplies CC0 materials and illumination maps. [Asphalt 01](https://polyhaven.com/a/asphalt_01), [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004), [Leafy Grass](https://polyhaven.com/a/leafy_grass), [Urban Street 01](https://polyhaven.com/a/urban_street_01), [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky).
- Morax Hub's World Vegetation and UltraDrive library supplied the source trees, grass and supporting foliage cards. The dedicated tree atlas uses four Blender-rendered crowns. The environment, rigs, controller, materials and route are assembled locally for Slipstream.
- The sound is synthesized in real time. [Driving video](https://x.com/Dijanvasileski/status/2131519804179616166) and the supplied still served as visual references. Additional concept studies were created using the built-in ImageGen tool. [Prompts](references/PROMPTS.md).

## Runtime and technical references

- [Three.js](https://github.com/mrdoob/three.js) r180, [MIT license](vendor/package/LICENSE).
- [Microsoft WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3405.78), [license](WebView2-LICENSE.txt).
- Barlow typeface, [SIL Open Font License](assets/fonts/OFL.txt).
- [img2threejs](https://github.com/img2threejs/img2threejs), [Sculta](https://github.com/wrong-nebula/sculta) and [Playbanana3](https://github.com/xikhar/playbanana3) were considered during concept research. These projects are not runtime dependencies.

