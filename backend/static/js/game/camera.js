(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;

    function create(world, viewport) {
        return {
            x: 0,
            y: 0,
            zoom: Config.camera.minZoom,
            viewWidth: viewport.width,
            viewHeight: viewport.height,
            worldWidth: world.width,
            worldHeight: world.height
        };
    }

    function clamp(camera) {
        const maxX = Math.max(0, camera.worldWidth - camera.viewWidth);
        const maxY = Math.max(0, camera.worldHeight - camera.viewHeight);

        camera.x = Math.min(Math.max(camera.x, 0), maxX);
        camera.y = Math.min(Math.max(camera.y, 0), maxY);
    }

    function desiredAxis(position, cameraPosition, viewSize, deadzoneSize) {
        const near = cameraPosition + (viewSize - deadzoneSize) / 2;
        const far = cameraPosition + (viewSize + deadzoneSize) / 2;

        if (position < near) return position - (viewSize - deadzoneSize) / 2;
        if (position > far) return position - (viewSize + deadzoneSize) / 2;

        return cameraPosition;
    }

    function update(camera, target, dt) {
        if (!target) return;

        const desiredX = desiredAxis(
            target.x,
            camera.x,
            camera.viewWidth,
            Config.camera.deadzoneWidth
        );
        const desiredY = desiredAxis(
            target.y,
            camera.y,
            camera.viewHeight,
            Config.camera.deadzoneHeight
        );

        const alpha = dt > 0
            ? 1 - Math.exp(-Config.camera.smoothing * dt)
            : 1;

        camera.x += (desiredX - camera.x) * alpha;
        camera.y += (desiredY - camera.y) * alpha;

        clamp(camera);
    }

    function snap(camera, target) {
        if (!target) return;

        camera.x = target.x - camera.viewWidth / 2;
        camera.y = target.y - camera.viewHeight / 2;

        clamp(camera);
    }

    function worldToScreen(camera, x, y) {
        return {
            x: (x - camera.x) * camera.zoom,
            y: (y - camera.y) * camera.zoom
        };
    }

    function screenToWorld(camera, x, y) {
        return {
            x: x / camera.zoom + camera.x,
            y: y / camera.zoom + camera.y
        };
    }

    global.LHT.Camera = {
        create: create,
        update: update,
        snap: snap,
        clamp: clamp,
        worldToScreen: worldToScreen,
        screenToWorld: screenToWorld
    };
})(window);
