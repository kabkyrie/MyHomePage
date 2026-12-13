(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const Config = global.LHT.Config;

    const PALETTE = {
        grass: ["#3f6b3a", "#456f3e", "#3a6335", "#48733f"],
        dirt: ["#7a5c38", "#816239", "#745634", "#85663c"],
        stone: ["#8b8678", "#938e80", "#827d6f", "#9a9486"],
        path_edge: ["#6d6a45", "#756f48", "#64613f", "#7b744c"]
    };

    const TREE_CANOPY = ["#2f5a2f", "#356534", "#285028", "#3b6d38"];

    let mapData = null;
    let tileSize = Config.world.tileSize;
    let columns = Config.world.columns;
    let rows = Config.world.rows;

    function hash(x, y) {
        let h = (x * 374761393 + y * 668265263) | 0;

        h = Math.imul(h ^ (h >>> 13), 1274126177);

        return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    }

    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function load(url) {
        return fetch(url, { credentials: "same-origin" })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error(
                        "Map request failed: " + response.status
                    );
                }

                return response.json();
            })
            .then(function (data) {
                validate(data);

                mapData = data;
                tileSize = data.tileSize || Config.world.tileSize;
                columns = data.columns || Config.world.columns;
                rows = data.rows || Config.world.rows;

                return data;
            });
    }

    function validate(data) {
        if (!data || !Array.isArray(data.ground)) {
            throw new Error("Map data has no ground layer.");
        }

        if (data.ground.length !== Config.world.rows) {
            throw new Error(
                "Map rows mismatch: " + data.ground.length
            );
        }

        for (const row of data.ground) {
            if (!Array.isArray(row) ||
                row.length !== Config.world.columns) {
                throw new Error("Map ground row width mismatch.");
            }
        }
    }

    function isReady() {
        return !!mapData;
    }

    function getMapData() {
        return mapData;
    }

    function getTile(tileX, tileY, layer) {
        if (!mapData) return null;

        const name = layer || "ground";
        const source = mapData[name];

        if (!Array.isArray(source)) return null;
        if (tileY < 0 || tileY >= source.length) return null;
        if (tileX < 0 || tileX >= source[tileY].length) return null;

        return source[tileY][tileX];
    }

    function worldToTile(x, y) {
        return {
            tileX: Math.floor(x / tileSize),
            tileY: Math.floor(y / tileSize)
        };
    }

    function tileToWorld(tileX, tileY) {
        return {
            x: tileX * tileSize,
            y: tileY * tileSize
        };
    }

    function drawGround(ctx, x0, y0, x1, y1) {
        for (let ty = y0; ty <= y1; ty++) {
            for (let tx = x0; tx <= x1; tx++) {
                const id = mapData.ground[ty][tx];
                const palette = PALETTE[id] || PALETTE.grass;
                const variant = palette[
                    Math.floor(hash(tx, ty) * palette.length)
                ];

                ctx.fillStyle = variant;
                ctx.fillRect(
                    tx * tileSize,
                    ty * tileSize,
                    tileSize,
                    tileSize
                );
            }
        }
    }

    function drawDetail(ctx, x0, y0, x1, y1) {
        if (!Array.isArray(mapData.detail)) return;

        for (let ty = y0; ty <= y1; ty++) {
            const row = mapData.detail[ty];

            if (!row) continue;

            for (let tx = x0; tx <= x1; tx++) {
                const detail = row[tx];

                if (!detail) continue;

                const px = tx * tileSize;
                const py = ty * tileSize;

                if (detail === "tuft") {
                    ctx.strokeStyle = "rgba(28, 58, 26, 0.65)";
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(px + 14, py + 22);
                    ctx.lineTo(px + 11, py + 13);
                    ctx.moveTo(px + 16, py + 22);
                    ctx.lineTo(px + 16, py + 11);
                    ctx.moveTo(px + 18, py + 22);
                    ctx.lineTo(px + 21, py + 14);
                    ctx.stroke();
                } else if (detail === "flower") {
                    ctx.fillStyle = "rgba(244, 224, 120, 0.9)";
                    ctx.fillRect(px + 15, py + 15, 2, 2);
                    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
                    ctx.fillRect(px + 13, py + 16, 2, 2);
                } else if (detail === "pebble") {
                    ctx.fillStyle = "rgba(70, 68, 62, 0.55)";
                    ctx.fillRect(px + 12, py + 17, 4, 3);
                }
            }
        }
    }

    function drawObjects(ctx, x0, y0, x1, y1) {
        if (!Array.isArray(mapData.objects)) return;

        for (const object of mapData.objects) {
            if (object.tileX < x0 - 1 || object.tileX > x1 + 1) continue;
            if (object.tileY < y0 - 2 || object.tileY > y1 + 1) continue;

            const cx = object.tileX * tileSize + tileSize / 2;
            const cy = object.tileY * tileSize + tileSize / 2;
            const shade = hash(object.tileX, object.tileY);

            ctx.fillStyle = "rgba(10, 24, 12, 0.22)";
            ctx.beginPath();
            ctx.ellipse(
                cx,
                cy + tileSize * 0.42,
                tileSize * 0.62,
                tileSize * 0.26,
                0,
                0,
                Math.PI * 2
            );
            ctx.fill();

            ctx.fillStyle = "#5a3d25";
            ctx.fillRect(cx - 3, cy, 6, tileSize * 0.46);

            ctx.fillStyle = TREE_CANOPY[
                Math.floor(shade * TREE_CANOPY.length)
            ];
            ctx.beginPath();
            ctx.arc(
                cx,
                cy - tileSize * 0.18,
                tileSize * (0.68 + shade * 0.12),
                0,
                Math.PI * 2
            );
            ctx.fill();

            ctx.fillStyle = "rgba(150, 196, 140, 0.22)";
            ctx.beginPath();
            ctx.arc(
                cx - tileSize * 0.16,
                cy - tileSize * 0.34,
                tileSize * 0.26,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }
    }

    function draw(ctx, camera) {
        if (!mapData) {
            ctx.fillStyle = "#20361f";
            ctx.fillRect(0, 0, Config.world.width, Config.world.height);
            return;
        }

        const viewWidth = camera.viewWidth || Config.viewport.width;
        const viewHeight = camera.viewHeight || Config.viewport.height;
        const x0 = clamp(Math.floor(camera.x / tileSize), 0, columns - 1);
        const y0 = clamp(Math.floor(camera.y / tileSize), 0, rows - 1);
        const x1 = clamp(
            Math.floor((camera.x + viewWidth) / tileSize),
            0,
            columns - 1
        );
        const y1 = clamp(
            Math.floor((camera.y + viewHeight) / tileSize),
            0,
            rows - 1
        );

        drawGround(ctx, x0, y0, x1, y1);
        drawDetail(ctx, x0, y0, x1, y1);
        drawObjects(ctx, x0, y0, x1, y1);
    }

    global.LHT.Tilemap = {
        load: load,
        isReady: isReady,
        getTile: getTile,
        worldToTile: worldToTile,
        tileToWorld: tileToWorld,
        draw: draw,
        getMapData: getMapData
    };
})(window);
