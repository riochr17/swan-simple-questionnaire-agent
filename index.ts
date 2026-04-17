require('dotenv').config();
import z from "zod";
import { AgentTool, loop, OpenAILLM, startAgentCLI } from "@ssww.one/framework";

export async function agent(at: AgentTool) {

  // 1. Knowledge Preparation
  await at.prepareKnowledge('You are a helpful assistant collecting user data.');
  await at.prepareKnowledge(
    `Questionnaire Format (all required data): name, email, phone number
    Your task is to collect data from the user based on the questionnaire format above
    in the correct order (order matters). The user may provide data in any order.`
  );
  
  // 2. Greetings
  at.print('> Hi please provide your name, email, and phone number please, thank you', true);

  // 3. Main loop (main user interaction)
  //    Gather all data and exit
  await loop(async () => {

    // 3.A. Check if data complete
    const has_complete_data: boolean = await at.askLLM(
      `Has the user provided all required data for the questionnaire?`, 
      z.boolean()
    );

    if (has_complete_data) {

      // 3.A.1: If has complete: process data and exit
      const data: string[] = await at.askLLM(
        `Extract the latest data provided by the user in the correct order 
        based on the required format. Return the result as an array of strings. 
        For optional fields, return an empty string.`, 
        z.array(z.string())
      );
      console.log({ data });
      at.exit('Thank you');
      return;

    } else {

      // 3.A.2: If not complete: gather more data
      const instruction = await at.waitForUserInstruction();
      const res = await at.askLLM(
        `User response: "${instruction}", now respond the user`
      );
      at.print(`> ${res}`, true);
    }
  });
}

startAgentCLI(agent, {
  llm: new OpenAILLM()
});
