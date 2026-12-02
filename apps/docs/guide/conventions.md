# Coordinates and lifecycle

Industrial3D uses meters, degrees in public options and a right-handed, Y-up coordinate system. XZ is the mounting plane. Each model starts centered at X = Z = 0. Factory loading doors face +Z. Solar tilt rises toward +Z. Positive rows move along +Z and positive columns along +X.

`bounds` and `anchors` are snapshots in model-local space at creation. Transform an anchor with `model.object3D.localToWorld(anchor.clone())`. Use `new Box3().setFromObject(model.object3D)` for current world bounds, including mounted children. Anchor vectors and bounds are readable snapshots and callers should clone before modifying them.

Add `object3D` to an existing scene and call `dispose()` when removing the model permanently. Disposal detaches it and releases its owned resources. Shared box geometry and generated cell textures stay alive until the last model releases its lease. Disposing a mounted factory does not dispose its separate array. Dispose arrays and factories individually. The industrial park owns and disposes all the models it composes.

A v1 configuration carries `version`, `type`, `id` and `parameters`. Save the model's resolved `config`. Unknown types, unsupported versions and invalid values throw `ModelConfigError`. Pass stable IDs from application data when persistence or business binding matters. A generated ID is unique within the JS module lifetime.
