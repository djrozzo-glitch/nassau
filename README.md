# Nassau 61B
Option B · Northwest study with rooflight, kitchen beside the bedroom, full-size bedroom · The Hague

Static WebGL2 walkthrough, adapted from the Blender design model. No build, external requests or API keys. Run `python3 -m http.server 8000` here and open http://localhost:8000. For a static host use the repository root as the publish directory.

Drag to look, use WASD / arrow keys or the touch joystick to walk. Select a viewpoint on the floor plan. The render button opens the corresponding Blender view. These images interpret the model and are not measurements. Interior doors are shown open for circulation. The stairwell is outside the walking area.

The Blender export in scene.json uses centimetres with Y up. Items contain material index, primitive (box, cylinder, ellipsoid), XYZ centre, XYZ dimensions, bevel and XYZW rotation quaternion. Patches contain material index and polygon vertices.

Three.js r179 and RoundedBoxGeometry are distributed under the MIT license in vendor/LICENSE.
