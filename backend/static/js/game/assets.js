(function (global) {
    "use strict";

    global.LHT = global.LHT || {};

    const cache = new Map();

    function loadImage(url) {
        if (!url) {
            return Promise.reject(
                new Error("Не задан путь к изображению.")
            );
        }

        if (cache.has(url)) {
            return cache.get(url);
        }

        const promise = new Promise(function (resolve, reject) {
            const image = new Image();

            image.onload = function () {
                if (!image.naturalWidth || !image.naturalHeight) {
                    reject(
                        new Error(
                            "Изображение пустое: " + url
                        )
                    );
                    return;
                }

                resolve(image);
            };

            image.onerror = function () {
                reject(
                    new Error(
                        "Не удалось загрузить изображение: " + url
                    )
                );
            };

            image.src = url;
        });

        cache.set(url, promise);

        return promise;
    }

    function loadImages(sources) {
        const names = Object.keys(sources);

        return Promise.all(names.map(function (name) {
            return loadImage(sources[name]).then(function (image) {
                return { name: name, image: image };
            }).catch(function (error) {
                throw new Error(
                    name + ": " + error.message
                );
            });
        })).then(function (loaded) {
            const result = {};

            for (const item of loaded) {
                result[item.name] = item.image;
            }

            return result;
        });
    }

    global.LHT.Assets = {
        loadImage: loadImage,
        loadImages: loadImages
    };
})(window);
