import type { CategoryData } from '../domain/content/types'
import { animals } from './categories/animals'
import { cinema } from './categories/cinema'
import { clothes } from './categories/clothes'
import { festivities } from './categories/festivities'
import { food } from './categories/food'
import { home } from './categories/home'
import { jobs } from './categories/jobs'
import { music } from './categories/music'
import { nature } from './categories/nature'
import { places } from './categories/places'
import { sports } from './categories/sports'
import { transport } from './categories/transport'

export const categoryIds = [
  'home',
  'food',
  'animals',
  'music',
  'places',
  'cinema',
  'nature',
  'transport',
  'sports',
  'jobs',
  'clothes',
  'festivities',
] as const

export const categoryData: CategoryData = {
  home,
  food,
  animals,
  music,
  places,
  cinema,
  nature,
  transport,
  sports,
  jobs,
  clothes,
  festivities,
}
