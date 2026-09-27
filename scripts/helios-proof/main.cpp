#include "PlantArchitecture.h"
#include <fstream>
#include <iostream>
#include <json.hpp>

using namespace helios;
using nlohmann::json;

uint scalePrototype(Context *context, LeafPrototype *, int) {
    const vec3 base(0, 0, 0), left(0.28f, -0.18f, 0.02f), right(0.28f, 0.18f, 0.02f);
    const vec3 ridge(0.38f, 0, 0.11f), tip(1, 0, 0);
    const RGBcolor green(0.32f, 0.47f, 0.23f);
    return context->addPolymeshObject({
        context->addTriangle(base, left, ridge, green),
        context->addTriangle(base, ridge, right, green),
        context->addTriangle(left, tip, ridge, green),
        context->addTriangle(ridge, tip, right, green),
    });
}

uint awlPrototype(Context *context, LeafPrototype *, int) {
    const vec3 base(0, 0, 0), left(0.2f, -0.065f, 0.01f), right(0.2f, 0.065f, 0.01f);
    const vec3 ridge(0.3f, 0, 0.065f), tip(1, 0, 0);
    const RGBcolor green(0.38f, 0.52f, 0.28f);
    return context->addPolymeshObject({
        context->addTriangle(base, left, ridge, green),
        context->addTriangle(base, ridge, right, green),
        context->addTriangle(left, tip, ridge, green),
        context->addTriangle(ridge, tip, right, green),
    });
}

json point(vec3 v) {
    return {std::round(double(v.x) * 1e7) / 1e4, std::round(double(v.y) * 1e7) / 1e4, std::round(double(v.z) * 1e7) / 1e4};
}

ShootParameters juniperParameters(Context &context, bool whip) {
    ShootParameters shoot(context.getRandomGenerator());
    auto &p = shoot.phytomer_parameters;
    p.internode.pitch = 0;
    p.internode.phyllotactic_angle = 60;
    p.internode.radius_initial = 0.00018;
    p.internode.length_segments = 1;
    p.internode.radial_subdivisions = 8;
    p.internode.max_vegetative_buds_per_petiole = 0;
    p.internode.max_floral_buds_per_petiole = 0;
    p.petiole.petioles_per_internode = 3;
    p.petiole.pitch = 12;
    p.petiole.length = 0;
    p.petiole.radius = 0;
    p.petiole.curvature = 0;
    p.petiole.length_segments = 1;
    p.leaf.leaves_per_petiole = 1;
    p.leaf.pitch = 0;
    p.leaf.yaw = 0;
    p.leaf.roll = 0;
    p.leaf.prototype_scale = whip ? 0.003 : 0.002;
    p.leaf.prototype.prototype_function = whip ? awlPrototype : scalePrototype;
    p.leaf.prototype.unique_prototypes = 1;
    shoot.max_nodes = 12;
    shoot.internode_length_max = whip ? 0.0024 : 0.00075;
    shoot.internode_length_min = whip ? 0.0024 : 0.00075;
    shoot.phyllochron_min = 2;
    shoot.elongation_rate_max = 0.12;
    shoot.leaf_expansion_rate_max = 0.25;
    shoot.girth_area_factor = 0;
    return shoot;
}

json snapshot(Context &context, PlantArchitecture &architecture, uint plant, int day) {
    json shoots = json::array();
    for (auto id : architecture.getAllShootIDs(plant)) {
        const auto &s = architecture.getPlantShoot(plant, id);
        json nodes = json::array();
        for (size_t n = 0; n < s->phytomers.size(); n++) {
            auto &p = s->phytomers[n];
            json leaves = json::array();
            for (size_t slot = 0; slot < p->leaf_objIDs.size(); slot++) {
                for (size_t l = 0; l < p->leaf_objIDs[slot].size(); l++) {
                    uint obj = p->leaf_objIDs[slot][l];
                    if (!context.doesObjectExist(obj)) continue;
                    json faces = json::array();
                    for (uint uuid : context.getObjectPrimitiveUUIDs(obj)) {
                        json vertices = json::array();
                        for (auto v : context.getPrimitiveVertices(uuid)) vertices.push_back(point(v));
                        faces.push_back(vertices);
                    }
                    leaves.push_back({{"slot", slot}, {"leaflet", l}, {"base", point(p->leaf_bases[slot][l])},
                        {"direction", {p->petiole_axis_initial[slot].x, p->petiole_axis_initial[slot].y, p->petiole_axis_initial[slot].z}},
                        {"fraction", p->current_leaf_scale_factor[slot]}, {"area", context.getObjectArea(obj) * 1e6}, {"faces", faces}});
                }
            }
            json centerline = json::array();
            // Helios omits the shared junction from every internode after the first.
            if (n > 0) centerline.push_back(point(s->shoot_internode_vertices[n - 1].back()));
            for (auto v : s->shoot_internode_vertices[n]) centerline.push_back(point(v));
            json petioles = json::array();
            for (size_t slot = 0; slot < p->petiole_objIDs.size(); slot++) {
                if (!context.doesObjectExist(p->petiole_objIDs[slot])) continue;
                json points = json::array();
                for (auto v : p->petiole_vertices[slot]) points.push_back(point(v));
                petioles.push_back({{"centerline", points}, {"radius", p->petiole_radii[slot].front() * 1000}});
            }
            nodes.push_back({{"index", n}, {"age", p->age}, {"stemFraction", p->current_internode_scale_factor},
                {"centerline", centerline}, {"radius", s->shoot_internode_radii[n].back() * 1000},
                {"visiblePetioles", p->getExistingPetioleObjIDs().size()}, {"petioles", petioles}, {"leaves", leaves}});
        }
        shoots.push_back({{"id", id}, {"type", s->shoot_type_label}, {"nodes", nodes}});
    }
    return {{"day", day}, {"shoots", shoots}};
}

int main(int argc, char **argv) {
    if (argc != 3) {
        std::cerr << "Usage: juniper_proof OUTPUT_JSON VARIANT\n";
        return 1;
    }
    json output = {{"upstream", "da5103dfca17977ddd887abf8bd63ae5d58b4a8a"}, {"variant", argv[2]},
        {"units", "mm; mm2; uncalibrated model days"}, {"cases", json::array()}};
    for (const std::string name : {"ordinary", "whip", "bean"}) {
        Context context;
        context.seedRandomGenerator(1);
        PlantArchitecture architecture(&context);
        architecture.disableMessages();
        uint plant;
        if (name == "bean") {
            architecture.loadPlantModelFromLibrary("bean");
            for (auto [type, parameters] : architecture.getCurrentShootParameters()) {
                parameters.phytomer_parameters.leaf.prototype.subdivisions = 2;
                architecture.updateCurrentShootParameters(type, parameters);
            }
            plant = architecture.buildPlantInstanceFromLibrary(make_vec3(0, 0, 0), 0);
        } else {
            auto parameters = juniperParameters(context, name == "whip");
            architecture.defineShootType(name, parameters);
            plant = architecture.addPlantInstance(make_vec3(0, 0, 0), 0);
            architecture.addBaseStemShoot(plant, 1, make_AxisRotation(0, 0, 0), 0.00018,
                parameters.internode_length_max.val(), 0.1, 0.1, 0, name);
            architecture.setPlantPhenologicalThresholds(plant, 0, -1, -1, -1, -1, -1, 400, true);
            architecture.breakPlantDormancy(plant);
        }
        json frames = json::array();
        int previous = 0;
        for (int day : {0, 2, 4, 8, 16, 32}) {
            if (day > previous) architecture.advanceTime(plant, float(day - previous));
            frames.push_back(snapshot(context, architecture, plant, day));
            previous = day;
        }
        output["cases"].push_back({{"name", name}, {"seed", 1}, {"frames", frames}});
    }
    std::ofstream file(argv[1]);
    file << output.dump();
    std::cout << "Wrote " << argv[1] << "\n";
}
