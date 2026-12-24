import {journeyStateView} from './journeyState.js';
import {loginRewardView} from './dailyLogin.js';
import {outpostView} from './outpostView.js';
import {weeklyReadyCount} from './weeklyContractCore.js';

/** What is waiting at the Outpost. The map, the drawer and the Outpost tabs share these counts. */
export function outpostReadiness(save, now, view = outpostView(save, now)) {
  return {
    rewards: view.readyContracts + Number(loginRewardView(save, now).ready) + journeyStateView(save).ready.length + weeklyReadyCount(save, now),
    supplies: Number(view.hasSupplies) + Number(!view.restDisabled) + Number(!view.brewDisabled),
  };
}
