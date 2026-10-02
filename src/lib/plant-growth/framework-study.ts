import type { PlantDefinition } from '@plant-genesis/core';
import { youngJuniperDefinition } from '@plant-genesis/core/juvenile-species';

export const secondExtensionJuniperDefinition: PlantDefinition = structuredClone(youngJuniperDefinition);
secondExtensionJuniperDefinition.id = 'young-california-juniper-second-extension-hypothesis';
secondExtensionJuniperDefinition.name = 'Young California juniper (second extension hypothesis)';
secondExtensionJuniperDefinition.shoots['secondary-extension'] = structuredClone(secondExtensionJuniperDefinition.shoots.extension);
secondExtensionJuniperDefinition.shoots['secondary-extension'].nextType = 'secondary-extension';
secondExtensionJuniperDefinition.shoots.extension.buds.children = [{ type: 'secondary-extension', weight: 1 }];
