# Локальное распознавание Food-101

При запуске распознавания браузер загружает с того же сайта четыре файла общим размером 20 665 150 байт (около 20,7 МБ до сжатия). Изображение не входит в сетевые запросы. Приложение передаёт центральную часть снимка 224 × 224 во внутренний поток браузера, без EXIF, имени файла и геолокации. Отдельно от модели работает ручной выбор из каталога. Пользователь подтверждает результат.

## Веса и лицензии

- [AlexKoff88 / mobilenet_v2_food101](https://huggingface.co/AlexKoff88/mobilenet_v2_food101/tree/7d05d3878ee7f2aad7ad159018a8e5fdb4953d41), Apache License 2.0, копия в [LICENSE](LICENSE). Исходный файл pytorch_model.bin, SHA-256 `42cd5d9988f0830588b3be5107197c9b622c9b73426377975c07e8b24e346680`. Преобразование для проекта «Что готовим?» — извлечение обученных весов без оптимизатора и повторный экспорт в ONNX opset 17 для одного кадра FP32. Веса дополнительно не обучались. Предварительно экспортированный ONNX в исходном репозитории на контрольных кадрах давал почти одинаковые баллы для всех классов, поэтому в приложение не включён.
- Архитектура [Torchvision MobileNet V2](https://github.com/pytorch/vision/blob/v0.23.0/torchvision/models/mobilenetv2.py), BSD 3-Clause, [torch-LICENSE](torch-LICENSE).
- [ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0), Microsoft, MIT, [ORT-LICENSE](ORT-LICENSE), [ORT-NOTICES](ORT-NOTICES). Файлы движка скопированы из dist без изменений. Модель, WASM и оба JS-модуля размещены локально. При запуске проверяются длина и SHA-256 двоичных файлов ONNX и WASM.
- Эталонная [предобработка автора](https://github.com/AlexKoff88/mobilenetv2_food101/blob/main/validate_checkpoint.py) сокращает короткую сторону до 256 пикселей и вырезает центральный квадрат 224 × 224. В браузере используется раздельная билинейная фильтрация с подавлением наложения частот по двум осям и центральным кадрированием. Декодирование фото, уменьшение превью до 960 пикселей и округление могут немного менять результат. RGB делится на 255, затем применяется нормализация по каналам со средними 0,485 / 0,456 / 0,406 и стандартными отклонениями 0,229 / 0,224 / 0,225.
- Индексы 0…100 соответствуют [алфавитной сортировке Food-101 в Torchvision](https://github.com/pytorch/vision/blob/v0.23.0/torchvision/datasets/food101.py). Все 101 ключ в food-labels.js сопоставлены с [контрольным списком классов](https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX/blob/main/config.json). Другие модели при распознавании не используются.

## Выбор модели

Сопоставлены размеры весов [Swin Food-101](https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX/tree/main/onnx) и MobileNet. Swin q4 занимает 60 448 784 байта, quantized — 93 297 500 байт. Для мобильной загрузки выбран MobileNet с 9 385 781 байтом весов. Сравнительного испытания точности Swin не проводилось.

## Ограничения

Модель возвращает пять максимальных оценок softmax среди 101 известной категории. Она всегда выбирает классы даже для постороннего изображения, не разделяет блюда на тарелке и не определяет массу, ингредиенты, КБЖУ или цену. Оценки не калиброваны как вероятность правильного ответа. Заявленные автором 76,3 % top-1 относятся к его проверке Food-101. У приложения нет собственной оценки точности на репрезентативной выборке.

Требуются HTTPS или localhost, модульные Web Workers и WebAssembly SIMD. Используется один поток без WebGPU, SharedArrayBuffer и внешних CDN. [Матрица совместимости ONNX Runtime](https://onnxruntime.ai/docs/get-started/with-javascript/web.html#supported-versions) указывает поддержку WASM на iOS Safari. На физических iPhone эта сборка не проверена. При отсутствии кэша для первой загрузки нужна сеть. Браузер может очистить кэш при нехватке места. Поток завершается при очистке фото, выходе из раздела, ошибке, превышении 90 секунд на анализ или после минуты бездействия.

## Воспроизведение экспорта

Проверено с Python 3.12, torch 2.8.0+cpu, torchvision 0.23.0+cpu, onnx 1.17.0 и protobuf 5.29.5. Скачайте только исходный pytorch_model.bin по ссылке на зафиксированную версию выше. Внешние библиотеки для повторного экспорта в приложение не входят.

```python
from pathlib import Path
import hashlib, torch, torchvision, onnx

source = Path('pytorch_model.bin')
if hashlib.sha256(source.read_bytes()).hexdigest() != '42cd5d9988f0830588b3be5107197c9b622c9b73426377975c07e8b24e346680':
    raise ValueError('Unexpected source checkpoint')
torch.set_num_threads(1)
checkpoint = torch.load(source, weights_only=True, map_location='cpu')
model = torchvision.models.mobilenet_v2(num_classes=101)
model.load_state_dict({k.removeprefix('module.'):v for k,v in checkpoint['state_dict'].items()}, strict=True)
model.eval()
torch.onnx.export(model, torch.zeros(1,3,224,224), 'food.onnx', input_names=['input'], output_names=['output'], opset_version=17, dynamo=False)
onnx.checker.check_model('food.onnx')
```

Контрольные суммы файлов приложения приведены в [SHA256SUMS](SHA256SUMS).
