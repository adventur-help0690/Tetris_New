# Tetris - Modern HTML
## Contents
### Mechanics
- SRS rotation system and SRS kicktable
- 7-bag randomizer system
- Multiple piece preview (customizable)
- Hard drop, Hold, and soft drop mechanics
- Adding 180 rotation system (Similar to TETR.IO and Jstris)
- All-spin and All-spin mini mechanics (T-spin, I-spin, L-spin, J-spin, S-spin, Z-spin) from TETR.IO
- Adjustable line clear delay (0 for instant line clear, 1-2000ms for animation)
- ARE (Automatic Repeat Entry) and DCD (DAS Cut Delay) mechanics
## Customization
- Customizable keybinds
- Customizable sprites and colors
 + Support PNG, JPG, and GIF formats
- Customizable handings (ARR, DAS, SDF, and more)
- Customizable background music and sound effects
 + Support MP3, WAV, and OGG formats
- Customizable background images
 + Support PNG, JPG, and GIF formats

### Current controls
- Move: Left/Right arrows or A/D
- Soft drop: Down arrow or S
- Rotate clockwise: Up arrow or X
- Rotate counterclockwise: Z
- Hard drop: Space
- Hold: C or Shift

### Initial handling
The game simulation runs at 60 frames per second. Current handling is fixed at
ARR 0.6F, DAS 8F, DCD 0F, and SDF 40x. Changing direction immediately moves
the piece and starts a fresh DAS charge.

