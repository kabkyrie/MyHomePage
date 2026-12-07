(() => {
    "use strict";

    const root = document.getElementById("complexLab");

    if (!root) return;

    const functionsUrl = root.dataset.functionsUrl;
    const evaluateUrl = root.dataset.evaluateUrl;

    const elements = {
        functionSelect: document.getElementById("functionSelect"),
        selectedFormula: document.getElementById("selectedFormula"),
        domainCanvas: document.getElementById("domainCanvas"),
        mappingCanvas: document.getElementById("mappingCanvas"),

        zoomIn: document.getElementById("zoomIn"),
        zoomOut: document.getElementById("zoomOut"),
        resetView: document.getElementById("resetView"),

        error: document.getElementById("labError"),

        pointZ: document.getElementById("pointZ"),
        pointW: document.getElementById("pointW"),
        pointModulus: document.getElementById("pointModulus"),
        pointArgument: document.getElementById("pointArgument"),
        inspectorStatus: document.getElementById("inspectorStatus"),

        customExpression: document.getElementById("customExpression"),
        applyCustomExpression: document.getElementById("applyCustomExpression")
    };

    let currentFunction = null;
    let currentExpression = null;
    let compiledExpression = null;
    let zoom = 1;

    let hoverTimer = null;
    let activeRequest = null;
    let resizeObserver = null;

    const functionMetadata = new Map();



    function divideComplex(a, b) {
        const denominator =
            b.real * b.real + b.imag * b.imag;

        if (denominator === 0 || !Number.isFinite(denominator)) {
            return null;
        }

        return {
            real: (
                a.real * b.real +
                a.imag * b.imag
            ) / denominator,

            imag: (
                a.imag * b.real -
                a.real * b.imag
            ) / denominator
        };
    }


    function evaluateLocal(functionId, z) {
        const x = z.real;
        const y = z.imag;

        let result;

        switch (functionId) {
            case "identity":
                result = {
                    real: x,
                    imag: y
                };
                break;

            case "square":
                result = {
                    real: x * x - y * y,
                    imag: 2 * x * y
                };
                break;

            case "cube": {
                const square = {
                    real: x * x - y * y,
                    imag: 2 * x * y
                };

                result = {
                    real: square.real * x - square.imag * y,
                    imag: square.real * y + square.imag * x
                };
                break;
            }

            case "reciprocal":
                result = divideComplex(
                    { real: 1, imag: 0 },
                    z
                );
                break;

            case "shifted_reciprocal":
                result = divideComplex(
                    { real: 1, imag: 0 },
                    { real: x - 1, imag: y }
                );
                break;

            case "square_minus_one":
                result = {
                    real: x * x - y * y - 1,
                    imag: 2 * x * y
                };
                break;

            case "exp": {
                const amplitude = Math.exp(x);

                result = {
                    real: amplitude * Math.cos(y),
                    imag: amplitude * Math.sin(y)
                };
                break;
            }

            case "sin":
                result = {
                    real: Math.sin(x) * Math.cosh(y),
                    imag: Math.cos(x) * Math.sinh(y)
                };
                break;

            case "cos":
                result = {
                    real: Math.cos(x) * Math.cosh(y),
                    imag: -Math.sin(x) * Math.sinh(y)
                };
                break;

            default:
                return null;
        }

        if (
            !result ||
            !Number.isFinite(result.real) ||
            !Number.isFinite(result.imag)
        ) {
            return null;
        }

        return result;
    }


    function evaluateCurrent(z) {
        if (compiledExpression) {
            return compiledExpression(z);
        }

        return evaluateLocal(currentFunction, z);
    }



    function hsvToRgb(h, s, v) {
        const c = v * s;
        const x = c * (
            1 - Math.abs((h / 60) % 2 - 1)
        );
        const m = v - c;

        let r = 0;
        let g = 0;
        let b = 0;

        if (h < 60) {
            r = c;
            g = x;
        } else if (h < 120) {
            r = x;
            g = c;
        } else if (h < 180) {
            g = c;
            b = x;
        } else if (h < 240) {
            g = x;
            b = c;
        } else if (h < 300) {
            r = x;
            b = c;
        } else {
            r = c;
            b = x;
        }

        return [
            Math.round((r + m) * 255),
            Math.round((g + m) * 255),
            Math.round((b + m) * 255)
        ];
    }


    function getCanvasSize(canvas) {
        const rect = canvas.getBoundingClientRect();

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            1.5
        );

        const width = Math.max(
            1,
            Math.round(rect.width * dpr)
        );

        const height = Math.max(
            1,
            Math.round(rect.height * dpr)
        );

        if (
            canvas.width !== width ||
            canvas.height !== height
        ) {
            canvas.width = width;
            canvas.height = height;
        }

        return { width, height };
    }


    function niceGridStep(value) {
        const power = Math.pow(
            10,
            Math.floor(Math.log10(value))
        );

        const normalized = value / power;

        let multiplier;

        if (normalized < 1.5) {
            multiplier = 1;
        } else if (normalized < 3.5) {
            multiplier = 2;
        } else if (normalized < 7.5) {
            multiplier = 5;
        } else {
            multiplier = 10;
        }

        return multiplier * power;
    }


    function drawCoordinateGrid(ctx, width, height, unitsPerPixel) {
        const minReal = -width / 2 * unitsPerPixel;
        const maxReal = width / 2 * unitsPerPixel;

        const minImag = -height / 2 * unitsPerPixel;
        const maxImag = height / 2 * unitsPerPixel;

        const step = niceGridStep(
            8 * unitsPerPixel
        );

        ctx.save();

        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255,255,255,0.12)";

        for (
            let x = Math.ceil(minReal / step) * step;
            x <= maxReal;
            x += step
        ) {
            const px = width / 2 + x / unitsPerPixel;

            ctx.beginPath();
            ctx.moveTo(px, 0);
            ctx.lineTo(px, height);
            ctx.stroke();
        }

        for (
            let y = Math.ceil(minImag / step) * step;
            y <= maxImag;
            y += step
        ) {
            const py = height / 2 - y / unitsPerPixel;

            ctx.beginPath();
            ctx.moveTo(0, py);
            ctx.lineTo(width, py);
            ctx.stroke();
        }

        ctx.strokeStyle = "rgba(220,240,245,0.55)";
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width / 2, height);
        ctx.stroke();

        ctx.fillStyle = "rgba(220,240,245,0.7)";
        ctx.font = "12px Arial";
        ctx.fillText("Re", width - 25, height / 2 - 9);
        ctx.fillText("Im", width / 2 + 9, 15);

        ctx.restore();
    }


    function drawDomainColoring() {
        const canvas = elements.domainCanvas;

        if (!canvas || (!currentFunction && !compiledExpression)) return;

        const ctx = canvas.getContext("2d");

        const { width, height } = getCanvasSize(canvas);

        const unitsPerPixel = 4 / (zoom * height);

        const image = ctx.createImageData(width, height);
        const pixels = image.data;

        for (let py = 0; py < height; py++) {
            const imag = (
                height / 2 - py
            ) * unitsPerPixel;

            for (let px = 0; px < width; px++) {
                const real = (
                    px - width / 2
                ) * unitsPerPixel;

                const value = evaluateCurrent(
                    { real, imag }
                );

                const index = (py * width + px) * 4;

                if (!value) {
                    pixels[index] = 9;
                    pixels[index + 1] = 14;
                    pixels[index + 2] = 17;
                    pixels[index + 3] = 255;
                    continue;
                }

                const modulus = Math.hypot(
                    value.real,
                    value.imag
                );

                if (!Number.isFinite(modulus) || modulus === 0) {
                    pixels[index] = 9;
                    pixels[index + 1] = 14;
                    pixels[index + 2] = 17;
                    pixels[index + 3] = 255;
                    continue;
                }

                const argument = Math.atan2(
                    value.imag,
                    value.real
                );

                const hue = (
                    (argument + Math.PI) /
                    (2 * Math.PI)
                ) * 360;

                const logMagnitude = Math.log(modulus);

                let brightness = (
                    0.30 +
                    0.62 * (
                        0.5 +
                        Math.atan(logMagnitude) / Math.PI
                    )
                );

                const decade = (
                    logMagnitude / Math.LN10
                );

                const contourDistance = Math.abs(
                    decade - Math.round(decade)
                );

                if (contourDistance < 0.035) {
                    brightness *= 0.72;
                }

                const [r, g, b] = hsvToRgb(
                    hue,
                    0.88,
                    brightness
                );

                pixels[index] = r;
                pixels[index + 1] = g;
                pixels[index + 2] = b;
                pixels[index + 3] = 255;
            }
        }

        ctx.putImageData(image, 0, 0);

        drawCoordinateGrid(
            ctx,
            width,
            height,
            unitsPerPixel
        );
    }


    function drawMapping() {
        const canvas = elements.mappingCanvas;

        if (!canvas || (!currentFunction && !compiledExpression)) return;

        const ctx = canvas.getContext("2d");
        const { width, height } = getCanvasSize(canvas);

        ctx.fillStyle = "#0c1114";
        ctx.fillRect(0, 0, width, height);

        const domainHalfY = 2 / zoom;
        const domainHalfX = domainHalfY * width / height;

        const divisions = 12;
        const samples = 180;

        const curves = [];
        const magnitudes = [];

        function sampleCurve(axis, fixed) {
            const points = [];

            for (let i = 0; i < samples; i++) {
                const t = -1 + 2 * i / (samples - 1);

                const z = axis === "real"
                    ? {
                        real: fixed,
                        imag: t * domainHalfY
                    }
                    : {
                        real: t * domainHalfX,
                        imag: fixed
                    };

                const w = evaluateCurrent(z);

                if (!w || Math.hypot(w.real, w.imag) > 1e7) {
                    points.push(null);
                    continue;
                }

                points.push(w);

                magnitudes.push(
                    Math.max(Math.abs(w.real), Math.abs(w.imag))
                );
            }

            curves.push({ axis, points });
        }

        for (let i = -divisions / 2; i <= divisions / 2; i++) {
            sampleCurve("real", i * domainHalfX / (divisions / 2));
            sampleCurve("imag", i * domainHalfY / (divisions / 2));
        }

        if (magnitudes.length === 0) return;

        magnitudes.sort((a, b) => a - b);

        const percentile = magnitudes[
            Math.floor((magnitudes.length - 1) * 0.92)
        ];

        const limit = Math.max(0.75, percentile * 1.15);

        const scale = Math.min(width, height) / (2 * limit);

        const centerX = width / 2;
        const centerY = height / 2;

        const visibleReal = width / (2 * scale);
        const visibleImag = height / (2 * scale);

        function toScreen(w) {
            return {
                x: centerX + w.real * scale,
                y: centerY - w.imag * scale
            };
        }

        const step = niceGridStep(limit / 4);

        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.10)";
        ctx.lineWidth = 1;

        for (
            let x = Math.ceil(-visibleReal / step) * step;
            x <= visibleReal;
            x += step
        ) {
            const px = centerX + x * scale;

            ctx.beginPath();
            ctx.moveTo(px, 0);
            ctx.lineTo(px, height);
            ctx.stroke();
        }

        for (
            let y = Math.ceil(-visibleImag / step) * step;
            y <= visibleImag;
            y += step
        ) {
            const py = centerY - y * scale;

            ctx.beginPath();
            ctx.moveTo(0, py);
            ctx.lineTo(width, py);
            ctx.stroke();
        }

        ctx.strokeStyle = "rgba(220,240,245,0.55)";
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(centerX, 0);
        ctx.lineTo(centerX, height);
        ctx.stroke();

        ctx.fillStyle = "rgba(220,240,245,0.7)";
        ctx.font = "12px Arial";
        ctx.fillText("Re", width - 25, centerY - 9);
        ctx.fillText("Im", centerX + 9, 15);

        ctx.restore();

        for (const curve of curves) {
            ctx.beginPath();

            ctx.strokeStyle = curve.axis === "real"
                ? "rgba(85,201,223,0.75)"
                : "rgba(220,235,240,0.55)";

            ctx.lineWidth = 1.25;

            let previous = null;

            for (const w of curve.points) {
                if (
                    !w ||
                    Math.abs(w.real) > visibleReal * 1.1 ||
                    Math.abs(w.imag) > visibleImag * 1.1
                ) {
                    previous = null;
                    continue;
                }

                const point = toScreen(w);

                const jump = previous
                    ? Math.hypot(
                        point.x - previous.x,
                        point.y - previous.y
                    )
                    : 0;

                if (
                    !previous ||
                    jump > Math.min(width, height) * 0.18
                ) {
                    ctx.moveTo(point.x, point.y);
                } else {
                    ctx.lineTo(point.x, point.y);
                }

                previous = point;
            }

            ctx.stroke();
        }
    }



    function formatNumber(value) {
        if (Math.abs(value) < 1e-10) {
            return "0";
        }

        return Number(
            value.toPrecision(6)
        ).toString();
    }


    function formatComplex(real, imag) {
        const r = formatNumber(real);
        const i = formatNumber(Math.abs(imag));

        if (Math.abs(imag) < 1e-10) {
            return r;
        }

        const sign = imag < 0 ? "−" : "+";

        return `${r} ${sign} ${i}i`;
    }


    function resetInspector() {
        elements.pointZ.textContent = "—";
        elements.pointW.textContent = "—";
        elements.pointModulus.textContent = "—";
        elements.pointArgument.textContent = "—";

        elements.inspectorStatus.textContent =
            "Наведи курсор на точку комплексной плоскости.";
    }


    function getComplexFromPointer(event) {
        const canvas = elements.domainCanvas;
        const rect = canvas.getBoundingClientRect();

        const px = (
            (event.clientX - rect.left) / rect.width
        ) * canvas.width;

        const py = (
            (event.clientY - rect.top) / rect.height
        ) * canvas.height;

        const unitsPerPixel = (
            4 / (zoom * canvas.height)
        );

        return {
            real: (
                px - canvas.width / 2
            ) * unitsPerPixel,

            imag: (
                canvas.height / 2 - py
            ) * unitsPerPixel
        };
    }


    async function requestPointValue(z) {
        if (activeRequest) {
            activeRequest.abort();
            activeRequest = null;
        }

        if (compiledExpression) {
            const result = compiledExpression(z);

            if (!result) {
                elements.pointW.textContent = "Не определено";
                elements.pointModulus.textContent = "—";
                elements.pointArgument.textContent = "—";
                elements.inspectorStatus.textContent =
                    "Выражение не определено в этой точке.";

                return;
            }

            const modulus = Math.hypot(result.real, result.imag);

            const argument = modulus === 0
                ? null
                : Math.atan2(result.imag, result.real);

            elements.pointZ.textContent = formatComplex(z.real, z.imag);

            elements.pointW.textContent = formatComplex(
                result.real,
                result.imag
            );

            elements.pointModulus.textContent = formatNumber(modulus);

            elements.pointArgument.textContent = argument === null
                ? "Не определён"
                : `${formatNumber(argument)} рад / ${formatNumber(argument * 180 / Math.PI)}°`;

            elements.inspectorStatus.textContent =
                "Пользовательская формула вычислена в браузере.";

            return;
        }

        activeRequest = new AbortController();

        const controller = activeRequest;

        elements.inspectorStatus.textContent =
            "Вычисление на сервере...";

        try {
            const response = await fetch(evaluateUrl, {
                method: "POST",
                credentials: "same-origin",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    function_id: currentFunction,
                    real: z.real,
                    imag: z.imag
                }),

                signal: controller.signal
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 422) {
                    elements.pointW.textContent = "Не определено";
                    elements.pointModulus.textContent = "—";
                    elements.pointArgument.textContent = "—";

                    elements.inspectorStatus.textContent =
                        data.error || "Функция не определена в этой точке.";

                    return;
                }

                throw new Error(
                    data.error || `Ошибка сервера: ${response.status}`
                );
            }

            elements.pointZ.textContent = formatComplex(
                data.z.real,
                data.z.imag
            );

            elements.pointW.textContent = formatComplex(
                data.result.real,
                data.result.imag
            );

            elements.pointModulus.textContent =
                formatNumber(data.modulus);

            if (data.argument.radians === null) {
                elements.pointArgument.textContent =
                    "Не определён";
            } else {
                elements.pointArgument.textContent =
                    `${formatNumber(data.argument.radians)} рад / ` +
                    `${formatNumber(data.argument.degrees)}°`;
            }

            elements.inspectorStatus.textContent =
                "Значение успешно вычислено Python API.";

        } catch (error) {
            if (error.name === "AbortError") {
                return;
            }

            showError(error.message);
            elements.inspectorStatus.textContent =
                "Не удалось выполнить вычисление.";
        }
    }



    function handlePointerMove(event) {
        if (!currentFunction && !compiledExpression) return;

        const z = getComplexFromPointer(event);

        elements.pointZ.textContent = formatComplex(
            z.real,
            z.imag
        );

        if (hoverTimer !== null) {
            clearTimeout(hoverTimer);
        }

        hoverTimer = setTimeout(() => {
            requestPointValue(z);
        }, 90);
    }


    function handlePointerLeave() {
        if (hoverTimer !== null) {
            clearTimeout(hoverTimer);
            hoverTimer = null;
        }

        if (activeRequest) {
            activeRequest.abort();
            activeRequest = null;
        }

        elements.inspectorStatus.textContent =
            "Наведи курсор на точку комплексной плоскости.";
    }


    function updateView() {
        drawDomainColoring();
        drawMapping();
    }


    function showError(message) {
        elements.error.textContent = message;
        elements.error.classList.remove("d-none");
    }


    function clearError() {
        elements.error.textContent = "";
        elements.error.classList.add("d-none");
    }



    async function loadFunctions() {
        try {
            const response = await fetch(functionsUrl, {
                method: "GET",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error(
                    `Не удалось получить список функций: HTTP ${response.status}`
                );
            }

            const data = await response.json();

            if (
                !Array.isArray(data.functions) ||
                data.functions.length === 0
            ) {
                throw new Error("Список функций пуст.");
            }

            elements.functionSelect.innerHTML = "";
            functionMetadata.clear();

            for (const func of data.functions) {
                const option = document.createElement("option");

                option.value = func.id;
                option.textContent = `${func.name} — ${func.formula}`;

                elements.functionSelect.appendChild(option);

                functionMetadata.set(func.id, func);
            }

            const customOption = document.createElement("option");
            customOption.value = "";
            customOption.textContent = "Своя формула (ввод ниже)";
            elements.functionSelect.appendChild(customOption);

            const defaultFunction =
                data.functions.find(
                    func => func.id === "square"
                ) || data.functions[0];

            currentFunction = defaultFunction.id;

            elements.functionSelect.value = currentFunction;

            elements.selectedFormula.textContent =
                defaultFunction.formula;

            resetInspector();
            clearError();
            updateView();

        } catch (error) {
            showError(error.message);

            elements.functionSelect.innerHTML =
                '<option value="">Ошибка загрузки функций</option>';
        }
    }



    function applyCustomExpression() {
        const expression = elements.customExpression.value.trim();

        try {
            const compiled = window.ComplexExpression.compile(expression);

            currentExpression = expression;
            compiledExpression = compiled;
            currentFunction = null;

            elements.functionSelect.value = "";

            elements.selectedFormula.textContent =
                `f(z) = ${expression}`;

            if (activeRequest) {
                activeRequest.abort();
                activeRequest = null;
            }

            resetInspector();
            clearError();
            updateView();

        } catch (error) {
            showError(`Ошибка формулы: ${error.message}`);
        }
    }

    elements.applyCustomExpression.addEventListener(
        "click",
        applyCustomExpression
    );

    elements.customExpression.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            applyCustomExpression();
        }
    });



    elements.functionSelect.addEventListener(
        "change",
        () => {
            const selectedId = elements.functionSelect.value;

            if (!selectedId) return;

            currentExpression = null;
            compiledExpression = null;
            currentFunction = selectedId;

            const metadata = functionMetadata.get(selectedId);

            elements.selectedFormula.textContent =
                metadata ? metadata.formula : "Выбери функцию";

            resetInspector();
            clearError();
            updateView();
        }
    );


    elements.zoomIn.addEventListener("click", () => {
        zoom = Math.min(zoom * 1.25, 16);
        updateView();
    });


    elements.zoomOut.addEventListener("click", () => {
        zoom = Math.max(zoom / 1.25, 0.25);
        updateView();
    });


    elements.resetView.addEventListener("click", () => {
        zoom = 1;
        updateView();
    });


    elements.domainCanvas.addEventListener(
        "pointermove",
        handlePointerMove
    );

    elements.domainCanvas.addEventListener(
        "pointerleave",
        handlePointerLeave
    );


    if ("ResizeObserver" in window) {
        resizeObserver = new ResizeObserver(() => {
            updateView();
        });

        resizeObserver.observe(elements.domainCanvas);
        resizeObserver.observe(elements.mappingCanvas);
    } else {
        window.addEventListener("resize", updateView);
    }


    loadFunctions();

})();
