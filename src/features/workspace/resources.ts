import datasets from '../datasets/resources.json'
import models from '../models/resources.json'
import applications from '../scenarios/resources.json'

export const records = [...datasets, ...models, ...applications]
