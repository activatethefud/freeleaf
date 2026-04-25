import { mount } from '@vue/test-utils'
import BasicAuth from '../components/BasicAuth.vue'

describe('BasicAuth Component', () => {
    describe('UI Elements', () => {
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

        it('has username input with correct attributes', () => {
            const wrapper = mount(BasicAuth)
            const input = wrapper.find('input[name="username"]')
            expect(input.exists()).toBe(true)
            expect(input.attributes('type')).toBe('text')
            expect(input.attributes('required')).toBeDefined()
        })

        it('has password input with correct attributes', () => {
            const wrapper = mount(BasicAuth)
            const input = wrapper.find('input[name="password"]')
            expect(input.exists()).toBe(true)
            expect(input.attributes('type')).toBe('password')
            expect(input.attributes('required')).toBeDefined()
        })

        it('has login button', () => {
            const wrapper = mount(BasicAuth)
            expect(wrapper.find('a[role="button"]').exists()).toBe(true)
        })
    })

    describe('Data State', () => {
        it('initializes with empty username and password', () => {
            const wrapper = mount(BasicAuth)
            expect(wrapper.vm.formUsername).toBe('')
            expect(wrapper.vm.formPassword).toBe('')
        })

        it('initializes with loggedIn as false', () => {
            const wrapper = mount(BasicAuth)
            expect(wrapper.vm.loggedIn).toBe(false)
        })

        it('initializes with wasmLoaded as false', () => {
            const wrapper = mount(BasicAuth)
            expect(wrapper.vm.wasmLoaded).toBe(false)
        })
    })

    describe('WASM State', () => {
        it('tracks wasm loading state', () => {
            const wrapper = mount(BasicAuth)
            expect(wrapper.vm.wasmLoading).toBe(true)
        })
    })

    describe('Form Interaction', () => {
        it('binds username to input', async () => {
            const wrapper = mount(BasicAuth)
            const input = wrapper.find('input[name="username"]')
            await input.setValue('testuser')
            expect(wrapper.vm.formUsername).toBe('testuser')
        })

        it('binds password to input', async () => {
            const wrapper = mount(BasicAuth)
            const input = wrapper.find('input[name="password"]')
            await input.setValue('testpass')
            expect(wrapper.vm.formPassword).toBe('testpass')
        })
    })
})