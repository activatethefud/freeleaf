import { mount } from '@vue/test-utils'
import BasicAuth from '../components/BasicAuth.vue'

describe('BasicAuth', () => {
  it('shows login form when not logged in', () => {
    const wrapper = mount(BasicAuth)
    expect(wrapper.text()).toContain('Please login')
    expect(wrapper.find('input[name="username"]').exists()).toBe(true)
    expect(wrapper.find('input[name="password"]').exists()).toBe(true)
  })

  it('renders slot content when logged in', () => {
    const wrapper = mount(BasicAuth, {
      global: {
        stubs: {
          slot: {
            render() {
              return this.$slots.default()
            }
          }
        }
      },
      data() {
        return { loggedIn: true }
      },
      slots: {
        default: '<div>Protected Content</div>'
      }
    })
    expect(wrapper.text()).toContain('Protected Content')
    expect(wrapper.text()).not.toContain('Please login')
  })
})