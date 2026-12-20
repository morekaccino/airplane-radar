# 3D model credits and licenses

Airplane Radar code is MIT licensed. The 3D aircraft models in this folder keep
their own open licenses. Do not remove this notice or the license files when
redistributing the models.

## Changes made to imported models

- Flightradar24 models: converted from glTF 1.0 to glTF 2.0, meshes simplified,
  textures resized to 1024 px and encoded as WebP.
- FlightAirMap models: textures resized and encoded as WebP, meshes simplified.
  Source copies came from `Ysurac/FlightAirMap-3dmodels/glTF2/`.
- NASA models: meshes simplified, textures resized and encoded as WebP.
- FGMEMBERS models: AC3D `.ac` geometry and referenced textures extracted from
  the source aircraft package, converted to glTF 2.0 with Assimp, legacy SGI
  `.rgb` textures decoded to PNG, meshes simplified, textures resized to 1024 px
  and encoded as WebP. Effect meshes (landing light cones, shadow planes) are
  stripped when the model loads.
- At runtime the browser renders every model as a green wireframe mesh over a
  dark green fill. Original textures and liveries are not displayed. No model
  is fetched from an external service at runtime; local files load on demand
  from `models/`.

License texts: `models/licenses/GPL-2.0.txt` and `models/licenses/GPL-3.0.txt`.

## Flightradar24 (GPL-2.0)

Source: <https://github.com/Flightradar24/fr24-3d-models> (GPL-2.0). That
repository credits the FlightGear project and FGMEMBERS aircraft authors.

| Model IDs |
| --- |
| `a318` `a319` `a320` `a321` `a332` `a333` `a343` `a346` `a359` `a380` |
| `ask21` `atr42` `b736` `b737` `b738` `b739` `b744` `b748` `b752` `b753` |
| `b762` `b763` `b764` `b772` `b773` `b788` `b789` `bae146` `beluga` |
| `citation` `crj700` `crj900` `cs100` `cs300` `e170` `e190` `heli` `pa28` `q400` |

## FlightAirMap 3dmodels (GPL-2.0, derived from FGMEMBERS)

Source: <https://github.com/Ysurac/FlightAirMap-3dmodels> (GPL-2.0). That
repository credits the FlightGear project and FGMEMBERS aircraft authors.
`c421` and `b407` folders have no local license file; their upstream FGMEMBERS
packages (`Cessna-421-Golden-Eagle`, `bell407`) are GPL-2.0.

| Model IDs |
| --- |
| `sr22` `c182` `c208` `c421` `c550` `pc12` `at75` `b407` `b707` `t134` |
| `e145` `crj2` `dr40` `pa18` `pa22` `pa32` `dhc4` `pc21` `ec35` `gazl` |
| `md11` `p40` |

## NASA Airborne Science 3D Models (public domain)

Source: <https://airbornescience.nasa.gov/content/3D_Models_Gallery> (NASA
media assets are free of copyright; see NASA media usage guidelines).

| Model IDs |
| --- |
| `b200` `dhc6` `c130` `g5` `dc8` |

## FGMEMBERS (GPL-2.0 / GPL-3.0)

Source: <https://github.com/FGMEMBERS>. Individual aircraft packages:

| Model ID | FGMEMBERS package | License | Main file used |
| --- | --- | --- | --- |
| `il76` | `IL-76` | GPL-2.0 | `Models/il76.ac` |
| `da42` | `Diamond-Da42` | GPL-2.0 | `Models/da42.ac` |
| `c337` | `Cessna337` | GPL-2.0 | `Models/Cessna337_Skymaster.ac` |
| `tb10` | `Socata-ST10` | GPL-2.0 | `Models/st10.ac` |
| `b206` | `Bell-206` | GPL-2.0 | `Models/bell206.ac` |
| `ka50` | `Ka-50` | GPL-2.0 | `Models/ka50.ac` |
| `b350` | `KingAir-350` | GPL-2.0 | `Models/KingAir.ac` |
| `mi24` | `Mil-Mi-24` | GPL-2.0 | `Models/mi24.ac` |
| `su27` | `SU-27` | GPL-2.0 | `Models/Su-27.ac` |
| `mig29` | `MiG-29` | GPL-2.0 | `Models/Mig-29.ac` |
| `mig31` | `mig31-foxhound` | GPL-2.0 | `Models/mig31-foxhound.ac` |
| `yak130` | `Yak-130` | GPL-3.0 | `Models/Yak-130.ac` |
| `c172` | `c172p-detailed` | GPL-2.0 | `Models/c172-common.ac` |
| `tu154` | `tu154` | GPL (per package readme) | `Models/tu154B.ac` |
| `an24` | `an24b` | GPL-2.0 | `Models/Exterior/an24-model.ac` |
| `yak40` | `Yak-40` | GPL-3.0 | `Model/yak-40.ac` |
| `an12` | `Antonov-An-12` | GPL-2.0 | `Models/an12.ac` |
| `an22` | `Antonov-An-22` | GPL-2.0 | `Models/an22.ac` |
| `c561` | `C561` | GPL-2.0 | `Models/c561.ac` |
| `fa50` | `Falcon-50` | GPL-2.0 | `Models/falcon50.ac` |
| `g550` | `GulfstreamG550` | GPL-2.0 | `Models/GulfstreamG550.ac` |
| `do228` | `DO-228` | GPL-2.0 | `Models/do228.ac` |
| `dh8a` | `Dash8Q200` | GPL-2.0 | `Models/8q200.ac` |
| `f100` | `fokker100` | GPL-2.0 | `Models/f130/fokker130.ac` |
| `f22` | `F-22` | GPL-2.0 | `Models/F-22.ac` |
| `f35` | `F-35B` | GPL-3.0 | `Models/F-35B.ac` |
| `a400` | `a400m` | GPL-2.0 | `Models/A-400M.ac` |
| `c5` | `C-5` | GPL-2.0 | `Models/C-5_W_CF6.ac` |
| `b1` | `B-1B` | GPL-2.0 | `Models/b1b.ac` |
| `b52` | `B-52F` | GPL-2.0 | `Models/B-52F-002-027e.ac` |
| `harrier` | `Harrier_GR9` | GPL-2.0 | `Models/gr9vs2.ac` |
| `rafale` | `RafaleB` | GPL-2.0 | `Models/RafaleB17.ac` |
| `c150` | `c150` | GPL-2.0 | `Models/cessna150.ac` |
| `c152` | `c152` | GPL-2.0 | `Models/c152.ac` |
| `b712` | `717` | GPL-2.0 | `Models/717-200.ac` |
| `b722` | `727-200` | GPL-2.0 | `Models/727-200.ac` |
| `l1011` | `L-1011-500` | GPL-2.0 | `Models/L-1011-500.ac` |
| `a300` | `A300` | GPL-2.0 | `Models/A300-jw.ac` |
| `d328` | `do328` | GPL-2.0 | `Models/328-1xx.ac` |
| `r44` | `R44` | GPL-2.0 | `Models/r44.ac` |
| `b430` | `bell430` | GPL-2.0 | `Models/bell430.ac` |
| `as50` | `AS350` | GPL-2.0 | `Models/as350a-test.ac` |
| `be35` | `beech-v35` | GPL-2.0 | `Models/beech35.ac` |
| `f15` | `F-15C` | GPL-2.0 | `Models/f-15C.ac` |
| `f16` | `F-16C` | GPL-2.0 | `Models/F-16C.ac` |
| `f18` | `F-18C` | GPL-2.0 | `Models/F-18.ac` |
| `a10` | `A-10` | GPL-2.0 | `Models/A10-004-015l3B.ac` |
| `t38` | `T-38C` | GPL-2.0 | `Models/tallon.ac` |
| `pc9` | `PC-9M` | GPL-3.0 | `Models/T-6.ac` |
| `c750` | `CitationX` | GPL-2.0 | `Models/CitationX.ac` |
