"""Add a deform rig and a short pose test to the Sculta GLB. Requires NumPy."""

from copy import deepcopy
import json
from pathlib import Path
import struct

import numpy as np


DIRECTORY = Path(__file__).resolve().parent


def smoothstep(y, start, end):
    t = np.clip((y - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def x_rotation(angle):
    radians = np.deg2rad(angle) * 0.5
    return [np.sin(radians), 0, 0, np.cos(radians)]


def rig_model(source, destination):
    raw = source.read_bytes()
    json_size, = struct.unpack_from("<I", raw, 12)
    doc = json.loads(raw[20:20 + json_size])
    binary = bytearray(raw[28 + json_size:])
    nodes = doc["nodes"]
    mesh_nodes = list(nodes)
    source_meshes = doc["meshes"]
    doc["meshes"] = []
    joints, names, bind_heads = [], {}, {}

    def bone(name, point, parent=None):
        point = np.asarray(point)
        local = point - bind_heads[parent] if parent else point
        node = {"name": name, "translation": local.tolist()}
        if parent:
            nodes[joints[names[parent]]].setdefault("children", []).append(len(nodes))
        names[name] = len(joints)
        bind_heads[name] = point
        joints.append(len(nodes))
        nodes.append(node)

    bone("Hips", (0, .95, 0))
    bone("Spine", (0, 1.07, -.012), "Hips")
    bone("Chest", (0, 1.27, -.010), "Spine")
    bone("Neck", (0, 1.475, 0), "Chest")
    bone("Head", (0, 1.555, .003), "Neck")
    bone("CapeUpper", (0, 1.44, -.103), "Chest")
    bone("CapeMiddle", (.005, 1.08, -.167), "CapeUpper")
    bone("CapeLower", (-.01, .74, -.222), "CapeMiddle")

    digits = {"index": (.313, .732), "middle": (.334, .722), "ring": (.354, .732), "pinky": (.371, .746)}
    for side, sign in (("l", 1), ("r", -1)):
        bone(f"Clavicle_{side}", (sign * .082, 1.432, -.009), "Chest")
        bone(f"UpperArm_{side}", (sign * .184, 1.405, -.009), f"Clavicle_{side}")
        bone(f"Forearm_{side}", (sign * .250, 1.155, -.009), f"UpperArm_{side}")
        bone(f"Hand_{side}", (sign * .313, .862, .008), f"Forearm_{side}")
        bone(f"Thigh_{side}", (sign * .079, .908, -.013), "Hips")
        bone(f"Shin_{side}", (sign * .102, .501, .009), f"Thigh_{side}")
        bone(f"Foot_{side}", (sign * .12, .100, .002), f"Shin_{side}")
        bone(f"Thumb1_{side}", (sign * .304, .831, .012), f"Hand_{side}")
        bone(f"Thumb2_{side}", (sign * .288, .799, .025), f"Thumb1_{side}")
        for digit, (x, tip) in digits.items():
            bone(f"{digit}1_{side}", (sign * (x - .005), .800, .012), f"Hand_{side}")
            bone(f"{digit}2_{side}", (sign * x, tip + .041, .016), f"{digit}1_{side}")
            bone(f"{digit}3_{side}", (sign * x, tip + .022, .019), f"{digit}2_{side}")

    def add_data(array, component_type, shape, target=None, bounds=False):
        binary.extend(b"\0" * ((-len(binary)) % 4))
        blob = array.tobytes()
        view = {"buffer": 0, "byteOffset": len(binary), "byteLength": len(blob)}
        if target:
            view["target"] = target
        access = {"bufferView": len(doc["bufferViews"]), "componentType": component_type, "type": shape, "count": len(array)}
        if bounds:
            access.update(min=np.atleast_1d(array.min(axis=0)).tolist(), max=np.atleast_1d(array.max(axis=0)).tolist())
        doc["bufferViews"].append(view)
        binary.extend(blob)
        doc["accessors"].append(access)
        return len(doc["accessors"]) - 1

    def fit(part):
        side = part[-1]
        if part.startswith("sleeve"):
            return [f"Forearm_{side}", f"UpperArm_{side}", f"Clavicle_{side}"], [1.155, 1.422], [.055, .043]
        if part.startswith(("palm", "cuff")):
            return [f"Hand_{side}", f"Forearm_{side}"], [.862], [.031]
        if part.startswith("finger_"):
            digit = part.split("_")[1]
            tip = digits[digit][1]
            return [f"{digit}3_{side}", f"{digit}2_{side}", f"{digit}1_{side}", f"Hand_{side}"], [tip + .022, tip + .041, .800], [.008, .010, .008]
        if part.startswith("thumb"):
            return [f"Thumb2_{side}", f"Thumb1_{side}", f"Hand_{side}"], [.798, .832], [.013, .008]
        if part.startswith("leg"):
            return [f"Shin_{side}", f"Thigh_{side}", "Hips"], [.501, .910], [.079, .09]
        if part.startswith(("boot", "sole")):
            return [f"Foot_{side}", f"Shin_{side}"], [.105], [.052]
        if part == "torso":
            return ["Hips", "Spine", "Chest"], [1.065, 1.265], [.10, .11]
        if part == "cape":
            return ["CapeLower", "CapeMiddle", "CapeUpper", "Chest"], [.735, 1.079, 1.442], [.144, .14, .065]
        if part == "head":
            return ["Neck", "Head"], [1.551], [.036]
        if part == "zip_tape":
            return ["Spine", "Chest"], [1.265], [.11]
        if part in ("belt", "buckle", "buckle_inset"):
            return ["Spine"], [], []
        if part.startswith(("collar", "strap", "clasp", "zip_pull")):
            return ["Chest"], [], []
        return ["Head"], [], []

    for node in mesh_nodes:
        # Sculta shares meshes between translated copies. Bake placement before
        # assigning weights so both sides bind in the same coordinate system.
        mesh = deepcopy(source_meshes[node["mesh"]])
        mesh["name"] = node["name"]
        translation = node.pop("translation", None)
        node["mesh"] = len(doc["meshes"])
        doc["meshes"].append(mesh)
        node["skin"] = 0
        for primitive in mesh["primitives"]:
            attributes = primitive["attributes"]
            position = doc["accessors"][attributes["POSITION"]]
            view = doc["bufferViews"][position["bufferView"]]
            offset = view.get("byteOffset", 0) + position.get("byteOffset", 0)
            vertices = np.frombuffer(bytes(binary[offset:offset + position["count"] * 12]), dtype="<f4").reshape(-1, 3)
            if translation:
                vertices = vertices + np.asarray(translation, dtype="<f4")
                attributes["POSITION"] = add_data(vertices, 5126, "VEC3", 34962, bounds=True)
            heights = vertices[:, 1]
            part_joints, centers, spans = fit(node["name"])
            blends = [smoothstep(heights, center - span, center + span) for center, span in zip(centers, spans)]
            tracks = np.column_stack([np.ones_like(heights), *blends, np.zeros_like(heights)])
            weight = np.zeros((len(heights), 4), dtype="<f4")
            weight[:, :len(part_joints)] = np.maximum(0, tracks[:, :-1] - tracks[:, 1:])
            weight /= weight.sum(axis=1, keepdims=True)
            influence = np.zeros((len(heights), 4), dtype="<u2")
            influence[:, :len(part_joints)] = [names[name] for name in part_joints]
            attributes["JOINTS_0"] = add_data(influence, 5123, "VEC4", 34962)
            attributes["WEIGHTS_0"] = add_data(weight, 5126, "VEC4", 34962)

    inverse_binds = np.repeat(np.eye(4, dtype="<f4")[None], len(joints), axis=0)
    inverse_binds[:, 3, :3] = -np.asarray(list(bind_heads.values()))
    skin_access = add_data(inverse_binds, 5126, "MAT4")
    doc["skins"] = [{"name": "Saitama body and fingers", "joints": joints, "skeleton": joints[0], "inverseBindMatrices": skin_access}]
    doc["scenes"][0]["nodes"].append(joints[0])

    times = add_data(np.array([0, 0.7, 1.25, 1.9, 2.6], dtype="<f4"), 5126, "SCALAR", bounds=True)
    animation = {"name": "Guard and finger flex", "channels": [], "samplers": []}

    def pose(bone_name, angles):
        quaternions = np.array([x_rotation(angle) for angle in angles], dtype="<f4")
        output = add_data(quaternions, 5126, "VEC4")
        animation["channels"].append({"sampler": len(animation["samplers"]), "target": {"node": joints[names[bone_name]], "path": "rotation"}})
        animation["samplers"].append({"input": times, "output": output, "interpolation": "LINEAR"})

    pose("UpperArm_l", [0, -26, -30, -24, 0])
    pose("Forearm_l", [0, -55, -65, -58, 0])
    pose("UpperArm_r", [0, -14, -17, -16, 0])
    pose("Forearm_r", [0, -42, -51, -44, 0])
    pose("Head", [0, 3, 7, 2, 0])
    pose("CapeLower", [0, -4, 1, 3, 0])
    for side in ("l", "r"):
        for digit in digits:
            pose(f"{digit}1_{side}", [0, -22, -48, -16, 0])
            pose(f"{digit}2_{side}", [0, -30, -54, -21, 0])
            pose(f"{digit}3_{side}", [0, -15, -28, -18, 0])
    doc["animations"] = [animation]
    binary.extend(b"\0" * ((-len(binary)) % 4))
    doc["buffers"][0]["byteLength"] = len(binary)
    encoded = json.dumps(doc, separators=(",", ":")).encode()
    encoded += b" " * ((-len(encoded)) % 4)
    destination.write_bytes(
        struct.pack("<4sII", b"glTF", 2, 28 + len(encoded) + len(binary))
        + struct.pack("<I4s", len(encoded), b"JSON") + encoded
        + struct.pack("<I4s", len(binary), b"BIN\0") + binary
    )
    print(f"{destination.name}: {len(mesh_nodes)} skinned meshes, {len(joints)} joints, one pose-test clip")


if __name__ == "__main__":
    rig_model(DIRECTORY / "saitama-sculta.glb", DIRECTORY / "saitama-rigged.glb")
