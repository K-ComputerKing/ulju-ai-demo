import unittest
from io import BytesIO
from PIL import Image
from starlette.datastructures import UploadFile
from main import analyze


def frame(*boxes, size=(120,120)):
    image = Image.new("RGBA", size, "green")
    for box in boxes:
        image.paste("red", box)
    data = BytesIO()
    image.save(data, "PNG")
    data.seek(0)
    return UploadFile(data)


class DetectionTest(unittest.TestCase):
    def test_persistence(self):
        a, b = (10,10,30,30), (60,60,90,90)
        for span, expected in [(1,1300), (2,400)]:
            result = analyze([frame(),frame(a),frame(a,b)],45,300,span)
            self.assertEqual(result["total"], expected)
            self.assertEqual(result["valid"],14400)
            self.assertEqual(result["rows"][-1]["width"],20)

    def test_area_and_no_change(self):
        self.assertEqual(analyze([frame(),frame()],45,1,1)["rows"],[])
        self.assertEqual(analyze([frame(),frame((0,0,5,5))],45,26,1)["total"],0)

    def test_size(self):
        with self.assertRaises(ValueError):
            analyze([frame(),frame(size=(60,60))],45,1,1)


if __name__ == "__main__":
    unittest.main()
