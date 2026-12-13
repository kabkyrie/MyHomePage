(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    global.LHT.Config = {
        spatialScale: 2,

        world: {
            width: 2560,
            height: 1536,
            tileSize: 32,
            columns: 80,
            rows: 48,
            laneY: 768,
            laneTop: 672,
            laneBottom: 864,
            laneHeight: 192,
            heroStart: { x: 640, y: 832 }
        },

        viewport: {
            width: 960,
            height: 540
        },

        camera: {
            deadzoneWidth: 160,
            deadzoneHeight: 90,
            smoothing: 8,
            minZoom: 2,
            maxZoom: 3
        },

        waves: {
            interval: 30,
            maxPerTeam: 12,
            composition: ["melee", "melee", "melee", "ranged"],
            laneOffsets: [-90, -30, 30, 90],
            spawnXStep: 20
        },

        teams: {
            ally: "blue",
            enemy: "red"
        },

        hero: {
            radius: 44,
            clampMargin: 80,
            acceptRange: 6,
            facingThreshold: 4,
            projectileRadius: 14
        },

        creeps: {
            separation: 6,
            clampMargin: 70,
            projectileRadius: 10
        },

        pick: {
            radius: 64
        },

        spawns: {
            blue: { x: 96, y: 768 },
            red: { x: 2464, y: 768 }
        },

        creepTypes: {
            melee: {
                type: "melee",
                hp: 550,
                maxHp: 550,
                speed: 110,
                damage: 20,
                attackRange: 120,
                aggroRange: 280,
                attackCooldown: 1.2,
                projectileSpeed: 0,
                radius: 30
            },
            ranged: {
                type: "ranged",
                hp: 300,
                maxHp: 300,
                speed: 100,
                damage: 35,
                attackRange: 350,
                aggroRange: 440,
                attackCooldown: 1.6,
                projectileSpeed: 760,
                radius: 26
            }
        },

        economy: {
            lastHitGold: 40,
            denyGold: 20,
            denyThreshold: 0.5
        },

        colors: {
            blue: "#5b9cff",
            blueDark: "#1d3c72",
            blueLight: "#c7deff",
            red: "#f16b6b",
            redDark: "#6b2632",
            redLight: "#ffc4bf",
            gold: "#ffcf5a"
        }
    };
})(window);
