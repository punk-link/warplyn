import type { ApplicationServiceIntegration, ApplicationServiceStores, ApplicationSettingsDependencies } from "./application-service-contracts.js";
import type { ApplicationSkillServices } from "./application-skill-services.js";


export interface CreateApplicationServicesOptions {
    stores: ApplicationServiceStores;
    settings: ApplicationSettingsDependencies;
    integration?: ApplicationServiceIntegration;
    skills: ApplicationSkillServices;
}
