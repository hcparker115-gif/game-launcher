# The Reef · Seedance image-to-video prompts

One prompt per finished still. Upload the 4K master as the **first frame**. For loops, also set the same image as the **last frame**, so the clip ends where it starts.

- Masters: `web/public/art/master/<name>.jpg` (3840×2160, 16:9)
- Settings: 16:9, highest resolution offered, camera **fixed**. In Runway, generate in **Explore mode**.
- Seedance renders below 4K. Return the clips and they get upscaled to 3840×2160 to match the stills.
- Every prompt only describes motion. Titles, buttons and verdicts are drawn by the site, never in the video.

Shared negative prompt (append to every clip):

```
text, letters, logo, watermark, UI, camera movement, zoom, pan, cuts, flashing, strobing, new characters, morphing architecture, dolphin, dorsal fin, beak, tail fluke
```

## 1. hero-last-lantern: Discover hero and sign-in background
8 s, seamless loop (same first and last frame)

```
Locked camera, no zoom or pan. Deep underwater stillness in a drowned citadel. The two harbor seals glide slowly through the glowing orange gateway, bodies gently undulating, front flippers tucked, paired rear flippers sweeping side to side; they make a slow lazy circle and return to where they started. Shafts of blue light ripple down from the surface far above. Fine silt and tiny particles drift slowly upward. The furnace light behind the gate and windows flickers softly like embers. The sapphire lens in the bronze ring pulses with a faint slow glow. Pale coral fronds sway very slightly. The wolf statues, gate and towers stay perfectly still. Calm, majestic, seamless loop.
```

## 2. card-glasswake: Glasswake store card (plays on hover)
5 s, seamless loop

```
Locked camera. The pearl-silver survey submarine hovers in place in the flooded ice canyon, drifting forward only a few centimeters and back. Its headlight beam shimmers through the water. A thin trail of bubbles streams from the rear and rises. Turquoise caustic light ripples across the ice walls. Tiny ice flecks drift. The amber cockpit glows steadily. Ice cliffs stay still. Seamless loop.
```

## 3. card-cinder-relay: Cinder Relay store card (plays on hover)
5 s, seamless loop

```
Locked low-angle camera. The giant iron salvage walker stands in place and shifts its weight slightly; its huge arms sway a little. The furnace core in its chest breathes brighter and dimmer like a heartbeat. White steam and smoke billow from the factory behind and drift across the red storm sky. Water streams from the walker's legs and splashes on the wet rocks. The hanging cargo basket sways gently on its chain. Glowing embers float upward. Seamless loop.
```

## 4. card-last-lantern: The Last Lantern store card (plays on hover)
5 s, seamless loop

```
Locked camera. The silver mechanical wolf head stays completely still; only its amber eye glows a little brighter, then settles. Behind it, the sapphire lens above the gothic gate pulses softly. Kelp and seaweed in the foreground sway in a slow current. Blue light rays shimmer from above. Fine silt drifts past. Warm light in the gate windows flickers gently. Seamless loop.
```

## 5. empty-library: Library page when a member has no games
6 s, seamless loop

```
Locked, level camera. A quiet underwater dock interior. Soft blue light ripples through the big round window and moves across the floor. The thin blue guide strip in the empty brass cradle slowly brightens and dims. The water surface in the dock barely moves with tiny ripples. The wall lamp flickers very gently. A few specks of sediment float. The cradle stays empty. Calm, expectant, seamless loop.
```

## 6. empty-search: Search with no results
5 s, seamless loop

```
Locked camera. The silver listening dish stays still on the cliff. Far below, one faint sapphire ring ripples outward across the dark water of the canyon and fades. Low mist drifts slowly through the canyon. The small warm lights on the walkway twinkle softly. The distant sunset glow on the horizon shimmers. Quiet, empty, seamless loop.
```

## 7. scan-clean-backdrop: Passed scan verdict
4 s, seamless loop

```
Locked macro camera. The metal iris stays open around the sea-green lens. A single cool highlight travels once around the polished rim. Green light inside the lens breathes softly. Tiny bubbles rise slowly past the window behind. The brass lamp in the corner glows steadily. Everything is calm, clean and orderly. Seamless loop.
```

## 8. quarantine-backdrop: Quarantined build verdict
4 s, seamless loop

```
Locked head-on camera. The two heavy ribbed shutters stay firmly shut. The red octagonal latch at the center glows with a slow, steady pulse, never flashing. A thin line of tiny bubbles escapes from the seam of the shutters and rises. The lanterns on either side flicker gently. Dark water and the background stay still. Serious, locked, quiet. Seamless loop.
```

## 9. key-redeemed-backdrop: Access key redeemed
4 s, plays once and holds the last frame

```
Fixed close-up. The bronze ring around the brass key turns one notch clockwise and stops with a solid mechanical feel. A warm golden glint slides along the key from the teeth up to the bow. The sapphire in the key flares softly once, then settles. In the far background, waves break gently against the city and its windows twinkle. The key itself does not move.
```

## 10. default-game-cover: Placeholder cover for games without art
5 s, seamless loop

```
Locked camera. The faceted sapphire lamp glows on the stone quay, its light slowly refracting through the facets. The brass gimbal stays still. Kelp sways gently in the current. Blue light rays shimmer through the water. Distant harbor lights and glass domes twinkle softly. A few particles drift. Seamless loop.
```
